// Backward-compatible wrapper. New code uses ragService directly.
const { atlasVectorSearch, localSemanticSearch, searchKnowledge, askWithRAG } = require('./ragService');

module.exports = {
  atlasVectorSearch: async ({ query, question, limit = 5, user, ownerId, clientId }) => atlasVectorSearch({ question: question || query, limit, user, ownerId, clientId }),
  localSemanticSearch: async ({ query, question, limit = 5, user, ownerId, clientId }) => localSemanticSearch({ question: question || query, limit, user, ownerId, clientId }),
  searchKnowledge: async ({ query, question, limit = 5, user, ownerId, clientId }) => searchKnowledge({ question: question || query, limit, user, ownerId, clientId }),
  askWithRAG,
};
