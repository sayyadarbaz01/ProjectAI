const { WhatsAppMessage, WATemplate } = require('../models/WhatsApp');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { sendWhatsAppMessage } = require('../services/whatsappService');
const { initWebClient, getWebStatus, logoutWebClient } = require('../services/whatsappWebService');
const { writeAuditLog } = require('../services/auditService');

exports.getMessages = asyncHandler(async (req, res) => {
  const { clientId } = req.query;
  const filter = clientId ? { clientId } : {};
  const messages = await WhatsAppMessage.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: messages.length, data: messages });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const message = await sendWhatsAppMessage(req.body);
  await writeAuditLog({ req, action: 'WHATSAPP_SENT', resource: 'WhatsAppMessage', resourceId: message._id, after: message });
  res.status(201).json({ success: true, data: message });
});

exports.getTemplates = asyncHandler(async (req, res) => {
  const templates = await WATemplate.find().sort({ createdAt: -1 });
  res.json({ success: true, count: templates.length, data: templates });
});

exports.createTemplate = asyncHandler(async (req, res) => {
  const template = await WATemplate.create(req.body);
  res.status(201).json({ success: true, data: template });
});

exports.updateTemplate = asyncHandler(async (req, res) => {
  const template = await WATemplate.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!template) return res.status(404).json({ success: false, message: 'Template not found' });
  res.json({ success: true, data: template });
});

exports.deleteTemplate = asyncHandler(async (req, res) => {
  const template = await WATemplate.findByIdAndDelete(req.params.id);
  if (!template) return res.status(404).json({ success: false, message: 'Template not found' });
  res.json({ success: true, message: 'Template deleted' });
});


exports.getWebStatus = asyncHandler(async (req, res) => {
  res.json({ success: true, data: getWebStatus() });
});

exports.startWebClient = asyncHandler(async (req, res) => {
  const status = await initWebClient();
  res.json({ success: true, data: status });
});

exports.logoutWebClient = asyncHandler(async (req, res) => {
  const status = await logoutWebClient();
  res.json({ success: true, data: status });
});
