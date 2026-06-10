const mongoose = require('mongoose');

const automationRuleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    triggerType: {
      type: String,
      enum: ['CLIENT_CREATED', 'DUE_DATE_BEFORE', 'DOCS_PENDING', 'PAYMENT_OVERDUE', 'FILING_FILED', 'DUE_DATE_PASSED', 'SERVICE_TASK_DUE'],
      required: true,
    },
    actionType: {
      type: String,
      enum: ['CREATE_COMPLIANCE', 'SEND_REMINDER', 'REQUEST_DOCUMENTS', 'SEND_PAYMENT_FOLLOWUP', 'SEND_CONFIRMATION', 'MARK_OVERDUE', 'SEND_SERVICE_REMINDER'],
      required: true,
    },
    channel: { type: String, enum: ['whatsapp', 'email', 'system', 'both'], default: 'whatsapp' },
    appliesTo: [{ type: String, enum: ['GST', 'ITR', 'TDS', 'ADVANCE_TAX', 'PAYMENT', 'DOCUMENT', 'COMPANY_REGISTRATION', 'BOOKKEEPING', 'AUDIT', 'CONSULTATION', 'SERVICE_TASK'] }],
    daysBeforeDue: { type: Number, default: 7 },
    template: { type: String },
    enabled: { type: Boolean, default: true },
    lastRunAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AutomationRule', automationRuleSchema);
