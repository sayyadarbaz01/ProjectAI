const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    company: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    status: {
      type: String,
      enum: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'],
      default: 'new',
    },
    service: { type: String },
    value: { type: Number, default: 0 },
    source: { type: String, enum: ['Website', 'Referral', 'LinkedIn', 'Google', 'Cold Email', 'Other'], default: 'Other' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    assignee: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Lead', leadSchema);
