const mongoose = require('mongoose');

const complianceCalendarSchema = new mongoose.Schema(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    client: { type: String, required: true },
    type: { type: String, enum: ['GST', 'ITR', 'TDS', 'ADVANCE_TAX', 'COMPANY_REGISTRATION', 'BOOKKEEPING', 'AUDIT', 'CONSULTATION'], required: true },
    returnType: { type: String, required: true },
    period: { type: String, required: true },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'docs_pending', 'processing', 'review', 'filed', 'overdue'], default: 'pending' },
    sourceModel: { type: String },
    sourceId: { type: mongoose.Schema.Types.ObjectId },
    riskScore: { type: Number, default: 0 },
    automationNotes: { type: String },
  },
  { timestamps: true }
);

complianceCalendarSchema.index({ clientId: 1, type: 1, returnType: 1, period: 1 }, { unique: true });
module.exports = mongoose.model('ComplianceCalendar', complianceCalendarSchema);
