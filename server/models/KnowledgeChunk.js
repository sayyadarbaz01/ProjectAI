const mongoose = require('mongoose');

const knowledgeChunkSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    firmOwnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', index: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', index: true },

    title: { type: String, required: true },
    source: { type: String, default: 'manual' },
    sourceType: {
      type: String,
      enum: ['document', 'faq', 'manual', 'compliance', 'ai-answer', 'client-note'],
      default: 'manual',
      index: true,
    },
    text: { type: String, required: true },
    tags: [{ type: String, index: true }],
    embedding: [{ type: Number }],
    metadata: {
      documentType: String,
      fileName: String,
      service: String,
      provider: String,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  },
  { timestamps: true }
);

knowledgeChunkSchema.index({ title: 'text', text: 'text', tags: 'text' });
knowledgeChunkSchema.index({ ownerId: 1, clientId: 1, sourceType: 1, createdAt: -1 });

module.exports = mongoose.model('KnowledgeChunk', knowledgeChunkSchema);
