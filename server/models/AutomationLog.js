const mongoose = require('mongoose');

const automationLogSchema = new mongoose.Schema(
  {
    ruleId: { type: mongoose.Schema.Types.ObjectId, ref: 'AutomationRule' },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    filingId: { type: mongoose.Schema.Types.ObjectId },
    type: { type: String, enum: ['GST', 'ITR', 'TDS', 'ADVANCE_TAX', 'PAYMENT', 'DOCUMENT', 'AI', 'SERVICE_TASK', 'COMPANY_REGISTRATION', 'BOOKKEEPING', 'AUDIT', 'CONSULTATION'], default: 'GST' },
    action: { type: String, required: true },
    status: { type: String, enum: ['success', 'failed', 'skipped'], default: 'success' },
    message: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
    executedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AutomationLog', automationLogSchema);
