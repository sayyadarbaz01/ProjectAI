const mongoose = require('mongoose');

const taxComputationSchema = new mongoose.Schema(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', index: true },
    client: { type: String, required: true },
    type: { type: String, enum: ['GST', 'ITR', 'TDS', 'ADVANCE_TAX'], required: true, index: true },
    period: { type: String, required: true },
    source: { type: String, enum: ['manual', 'invoice-data', 'ai-assisted', 'import'], default: 'manual' },
    inputs: { type: mongoose.Schema.Types.Mixed, default: {} },
    output: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ['draft', 'review', 'approved', 'filed'], default: 'draft' },
    notes: { type: String },
  },
  { timestamps: true }
);

taxComputationSchema.index({ clientId: 1, type: 1, period: 1 }, { unique: false });

module.exports = mongoose.model('TaxComputation', taxComputationSchema);
