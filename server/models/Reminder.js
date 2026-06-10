const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    client: { type: String, required: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    dueDate: { type: String, required: true },
    type: { type: String, enum: ['gst', 'itr', 'tax', 'tds', 'doc', 'service', 'payment', 'other'], default: 'other' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    status: { type: String, enum: ['pending', 'sent', 'scheduled', 'done'], default: 'pending' },
    channel: { type: String, enum: ['whatsapp', 'email', 'both'], default: 'whatsapp' },
    notes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reminder', reminderSchema);
