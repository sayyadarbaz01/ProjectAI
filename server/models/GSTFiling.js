const mongoose = require('mongoose');

const gstFilingSchema = new mongoose.Schema(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    client: { type: String, required: true },
    gstNumber: { type: String, required: true },
    period: { type: String, required: true },
    returnType: {
      type: String,
      enum: ['GSTR-1', 'GSTR-3B', 'GSTR-9', 'GSTR-9C', 'GSTR-2A', 'GSTR-2B'],
      default: 'GSTR-3B',
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'filed', 'overdue'],
      default: 'pending',
    },
    filedDate: { type: String },
    dueDate: { type: String },
    taxAmount: { type: Number, default: 0 },
    assignee: { type: String },
    frequency: { type: String, enum: ['Monthly', 'Quarterly', 'Annual'], default: 'Monthly' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GSTFiling', gstFilingSchema);
