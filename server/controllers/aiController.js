const KnowledgeChunk = require('../models/KnowledgeChunk');
const Document = require('../models/Document');
const { createEmbedding } = require('../services/embeddingService');
const { askAI } = require('../services/aiService');
const { searchKnowledge, askWithRAG } = require('../services/ragService');
const { assertWithinLimit } = require('../services/usageLimitService');
const { DOCUMENT_SUMMARY_PROMPT, REMINDER_PROMPT } = require('../prompts/taxPrompts');

const ok = (res, data, message = 'success') => res.json({ success: true, message, data });
const ownerIdFor = (user) => user?.firmOwnerId || user?._id;

exports.getAIConfig = async (req, res, next) => {
  try {
    ok(res, {
      aiProvider: process.env.AI_PROVIDER || (process.env.OPENAI_API_KEY ? 'openai' : 'mock'),
      embeddingProvider: process.env.EMBEDDING_PROVIDER || (process.env.OPENAI_API_KEY ? 'openai' : 'local'),
      vectorSearchProvider: process.env.VECTOR_SEARCH_PROVIDER || (process.env.USE_ATLAS_VECTOR_SEARCH === 'true' ? 'mongodb_atlas' : 'local'),
      openAIConfigured: Boolean(process.env.OPENAI_API_KEY),
      atlasVectorSearchEnabled: process.env.USE_ATLAS_VECTOR_SEARCH === 'true' || process.env.VECTOR_SEARCH_PROVIDER === 'mongodb_atlas',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
      vectorIndex: process.env.MONGODB_VECTOR_INDEX || process.env.ATLAS_VECTOR_INDEX || 'knowledge_vector_index',
    });
  } catch (e) { next(e); }
};

exports.ingestKnowledge = async (req, res, next) => {
  try {
    const { title, text, source, tags, clientId, documentId, sourceType = 'manual', metadata } = req.body;
    if (!String(text || '').trim()) return res.status(400).json({ success: false, message: 'Knowledge text is required' });

    await assertWithinLimit({ user: req.user, feature: 'ai', increment: 1 });

    const embedding = await createEmbedding(text).catch(() => []);
    const item = await KnowledgeChunk.create({
      title: title || 'TaxFlow Knowledge',
      text: String(text).slice(0, 30000),
      source: source || 'manual',
      sourceType,
      tags: Array.isArray(tags) ? tags : String(tags || '').split(',').map((t) => t.trim()).filter(Boolean),
      embedding,
      clientId: clientId || undefined,
      documentId: documentId || undefined,
      ownerId: ownerIdFor(req.user),
      firmOwnerId: ownerIdFor(req.user),
      createdBy: req.user?._id,
      metadata: metadata || {},
    });

    ok(res, item, 'Knowledge added and embedding created');
  } catch (e) { next(e); }
};

exports.searchKnowledge = async (req, res, next) => {
  try {
    const q = req.query.q || '';
    const limit = Math.min(Number(req.query.limit || 5), 20);
    const results = await searchKnowledge({ question: q, limit, user: req.user, clientId: req.query.clientId });
    ok(res, results);
  } catch (e) { next(e); }
};

exports.ask = async (req, res, next) => {
  try {
    const question = String(req.body.question || '').trim();
    if (!question) return res.status(400).json({ success: false, message: 'Question is required' });

    await assertWithinLimit({ user: req.user, feature: 'ai', increment: 1 });

    const result = await askWithRAG({
      question,
      user: req.user,
      clientId: req.body.clientId,
      limit: Math.min(Number(req.body.limit || 5), 10),
    });

    await KnowledgeChunk.create({
      title: `AI Answer: ${question.slice(0, 80)}`,
      text: result.answer,
      source: 'ai-assistant',
      sourceType: 'ai-answer',
      tags: ['ai-answer'],
      ownerId: ownerIdFor(req.user),
      firmOwnerId: ownerIdFor(req.user),
      createdBy: req.user?._id,
      metadata: { provider: result.provider },
    }).catch(() => null);

    ok(res, {
      answer: result.answer,
      provider: result.provider,
      usage: result.usage,
      context: result.sources,
      sources: result.sources,
    }, 'AI answer generated');
  } catch (e) { next(e); }
};

exports.summarizeDocument = async (req, res, next) => {
  try {
    const { documentId, text, title, clientId } = req.body;
    let docText = text;
    let docTitle = title;
    let resolvedClientId = clientId;

    if (documentId) {
      const doc = await Document.findOne({ _id: documentId });
      if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
      docText = doc.ocrText || text || '';
      docTitle = doc.name || title || 'Client Document';
      resolvedClientId = doc.clientId || clientId;
    }

    if (!String(docText || '').trim()) return res.status(400).json({ success: false, message: 'Document text/OCR text is required' });
    await assertWithinLimit({ user: req.user, feature: 'ai', increment: 1 });

    const aiResult = await askAI({
      question: String(docText).slice(0, 9000),
      context: [],
      systemPrompt: DOCUMENT_SUMMARY_PROMPT,
    });

    const embedding = await createEmbedding(docText).catch(() => []);
    const chunk = await KnowledgeChunk.create({
      title: docTitle || 'Document Summary Source',
      text: String(docText).slice(0, 30000),
      source: documentId ? `document:${documentId}` : 'manual-document',
      sourceType: 'document',
      tags: ['document', 'summary-source'],
      embedding,
      clientId: resolvedClientId || undefined,
      documentId: documentId || undefined,
      ownerId: ownerIdFor(req.user),
      firmOwnerId: ownerIdFor(req.user),
      createdBy: req.user?._id,
    });

    ok(res, { summary: aiResult.answer, provider: aiResult.provider, chunkId: chunk._id }, 'Document summarized');
  } catch (e) { next(e); }
};

exports.generateReminder = async (req, res, next) => {
  try {
    const { clientName, pendingItem, dueDate, tone = 'professional' } = req.body;
    await assertWithinLimit({ user: req.user, feature: 'ai', increment: 1 });
    const question = `Client name: ${clientName || 'Client'}\nPending item: ${pendingItem || 'pending documents/work'}\nDue date: ${dueDate || 'not specified'}\nTone: ${tone}\nGenerate WhatsApp reminder.`;
    const aiResult = await askAI({ question, systemPrompt: REMINDER_PROMPT });
    ok(res, { message: aiResult.answer, provider: aiResult.provider }, 'Reminder generated');
  } catch (e) { next(e); }
};
