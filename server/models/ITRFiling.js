const mongoose = require('mongoose');

const itrFilingSchema = new mongoose.Schema(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    client: { type: String, required: true },
    ay: { type: String, required: true }, // Assessment Year e.g. "AY 2024-25"
    itrType: { type: String, enum: ['ITR-1', 'ITR-2', 'ITR-3', 'ITR-4'], default: 'ITR-1' },
    status: {
      type: String,
      enum: ['pending', 'docs_pending', 'processing', 'filed', 'overdue'],
      default: 'pending',
    },
    filedDate: { type: String },
    dueDate: { type: String },
    assignee: { type: String },
    income: { type: Number },
    taxPayable: { type: Number },
    refund: { type: Number },
    documents: [{ type: String }],
    documentsReceived: { type: Boolean, default: false },
    notes: { type: String },
    pendingFees: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ITRFiling', itrFilingSchema);
