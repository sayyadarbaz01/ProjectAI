const mongoose = require('mongoose');

const serviceTaskSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    firmOwnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    client: { type: String, required: true },
    serviceType: {
      type: String,
      enum: ['Company Registration', 'TDS Return', 'Bookkeeping', 'Audit', 'Consultation'],
      required: true,
    },
    taskType: { type: String, required: true },
    period: { type: String, default: '' },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ['pending', 'docs_pending', 'processing', 'review', 'completed', 'filed', 'overdue', 'cancelled'],
      default: 'pending',
    },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    assignee: { type: String, default: '' },
    fee: { type: Number, default: 0 },
    documentsRequired: [{ type: String }],
    documentsReceived: [{ type: String }],
    automationEnabled: { type: Boolean, default: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

serviceTaskSchema.index({ clientId: 1, serviceType: 1, taskType: 1, period: 1 });
module.exports = mongoose.model('ServiceTask', serviceTaskSchema);
