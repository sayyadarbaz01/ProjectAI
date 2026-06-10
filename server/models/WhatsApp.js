const mongoose = require('mongoose');

const whatsAppMessageSchema = new mongoose.Schema(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    client: { type: String, required: true },
    phone: { type: String, default: 'N/A', trim: true },
    type: { type: String, enum: ['reminder', 'document', 'payment', 'completed', 'custom', 'general', 'service-task'], default: 'custom' },
    direction: { type: String, enum: ['outgoing', 'incoming'], default: 'outgoing' },
    message: { type: String, required: true },
    status: { type: String, enum: ['sent', 'delivered', 'read', 'received', 'failed'], default: 'sent' },
    channel: { type: String, default: 'whatsapp' },
    attachment: { type: String },
    templateId: { type: String },
    provider: { type: String, default: 'log-only' },
    providerResponse: { type: mongoose.Schema.Types.Mixed },
    error: { type: String },
  },
  { timestamps: true }
);

const waTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, enum: ['reminder', 'alert', 'transaction', 'confirmation', 'document', 'payment', 'onboarding'] },
    status: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'pending' },
    sends: { type: Number, default: 0 },
    openRate: { type: Number, default: 0 },
    body: { type: String, required: true },
  },
  { timestamps: true }
);

const WhatsAppMessage = mongoose.model('WhatsAppMessage', whatsAppMessageSchema);
const WATemplate = mongoose.model('WATemplate', waTemplateSchema);

module.exports = { WhatsAppMessage, WATemplate };
