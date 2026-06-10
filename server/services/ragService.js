const KnowledgeChunk = require('../models/KnowledgeChunk');
const { createEmbedding, cosineSimilarity } = require('./embeddingService');
const { askAI } = require('./aiService');
const { TAX_SYSTEM_PROMPT } = require('../prompts/taxPrompts');

const buildOwnerFilter = ({ user, ownerId, clientId }) => {
  const resolvedOwnerId = ownerId || user?.firmOwnerId || user?._id;
  const filter = {};

  if (!['Admin', 'SuperAdmin', 'Manager'].includes(user?.role)) {
    filter.$or = [
      { ownerId: resolvedOwnerId },
      { firmOwnerId: resolvedOwnerId },
      { createdBy: user?._id },
    ].filter((item) => Object.values(item)[0]);
  } else if (resolvedOwnerId) {
    filter.$or = [
      { ownerId: resolvedOwnerId },
      { firmOwnerId: resolvedOwnerId },
      { createdBy: resolvedOwnerId },
    ];
  }

  if (clientId) filter.clientId = clientId;
  return filter;
};

const atlasVectorSearch = async ({ question, user, ownerId, clientId, limit = 5 }) => {
  const queryVector = await createEmbedding(question);
  if (!queryVector.length) return [];

  const index = process.env.MONGODB_VECTOR_INDEX || process.env.ATLAS_VECTOR_INDEX || 'knowledge_vector_index';
  const filter = {};
  const resolvedOwnerId = ownerId || user?.firmOwnerId || user?._id;
  if (resolvedOwnerId) filter.ownerId = { $eq: resolvedOwnerId };
  if (clientId) filter.clientId = { $eq: clientId };

  return KnowledgeChunk.aggregate([
    {
      $vectorSearch: {
        index,
        path: 'embedding',
        queryVector,
        numCandidates: 100,
        limit,
        ...(Object.keys(filter).length ? { filter } : {}),
      },
    },
    {
      $project: {
        title: 1,
        source: 1,
        sourceType: 1,
        text: 1,
        tags: 1,
        clientId: 1,
        documentId: 1,
        metadata: 1,
        score: { $meta: 'vectorSearchScore' },
      },
    },
  ]);
};

const localSemanticSearch = async ({ question, user, ownerId, clientId, limit = 5 }) => {
  const queryEmbedding = await createEmbedding(question);
  const filter = buildOwnerFilter({ user, ownerId, clientId });

  const regexTerms = String(question || '').split(/\s+/).filter((w) => w.length > 2).slice(0, 8);
  const textFilter = regexTerms.length
    ? { $or: regexTerms.map((term) => ({ text: { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } })) }
    : {};

  const docs = await KnowledgeChunk.find(Object.keys(filter).length ? filter : textFilter)
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();

  const candidates = docs.length ? docs : await KnowledgeChunk.find(textFilter).sort({ createdAt: -1 }).limit(100).lean();

  return candidates
    .map((chunk) => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding || []),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
};

const searchKnowledge = async ({ question, user, ownerId, clientId, limit = 5 }) => {
  const provider = (process.env.VECTOR_SEARCH_PROVIDER || (process.env.USE_ATLAS_VECTOR_SEARCH === 'true' ? 'mongodb_atlas' : 'local')).toLowerCase();
  if (provider === 'mongodb_atlas') {
    try {
      const atlas = await atlasVectorSearch({ question, user, ownerId, clientId, limit });
      if (atlas?.length) return atlas;
    } catch (err) {
      // Atlas vector index may not exist in local/dev. Fall back to local semantic search.
    }
  }
  return localSemanticSearch({ question, user, ownerId, clientId, limit });
};

const askWithRAG = async ({ question, user, ownerId, clientId, limit = 5 }) => {
  const chunks = await searchKnowledge({ question, user, ownerId, clientId, limit });
  const aiResult = await askAI({ question, context: chunks, systemPrompt: TAX_SYSTEM_PROMPT });

  return {
    ...aiResult,
    sources: chunks.map((chunk) => ({
      title: chunk.title,
      source: chunk.source,
      sourceType: chunk.sourceType,
      clientId: chunk.clientId,
      documentId: chunk.documentId,
      score: chunk.score,
    })),
  };
};

module.exports = {
  atlasVectorSearch,
  localSemanticSearch,
  searchKnowledge,
  askWithRAG,
};
