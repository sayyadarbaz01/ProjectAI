const { WhatsAppMessage } = require('../models/WhatsApp');
const { sendViaWhatsAppWeb } = require('./whatsappWebService');

const renderTemplate = (template = '', data = {}) => template.replace(/{{\s*(\w+)\s*}}/g, (_, key) => data[key] ?? '');

const normalizePhone = (phone = '') => String(phone || '').trim();

const getClientPhone = (source = {}) => normalizePhone(
  source.phone ||
  source.mobile ||
  source.mobileNumber ||
  source.whatsapp ||
  source.whatsappNumber ||
  source.contactNumber ||
  ''
);

const sendViaMeta = async ({ phone, message }) => {
  const token = process.env.META_WHATSAPP_TOKEN;
  const phoneNumberId = process.env.META_WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) throw new Error('Meta WhatsApp credentials missing');
  const response = await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: phone, type: 'text', text: { body: message } }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || 'Meta WhatsApp send failed');
  return data;
};

const sendViaTwilio = async ({ phone, message }) => {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) throw new Error('Twilio credentials missing');
  const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
  const body = new URLSearchParams({
    From: process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886',
    To: phone.startsWith('whatsapp:') ? phone : `whatsapp:${phone}`,
    Body: message,
  });
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Twilio WhatsApp send failed');
  return data;
};

const sendViaGupshup = async ({ phone, message }) => {
  const apiKey = process.env.GUPSHUP_API_KEY;
  const source = process.env.GUPSHUP_SOURCE_PHONE;
  if (!apiKey || !source) throw new Error('Gupshup credentials missing');
  const body = new URLSearchParams({
    channel: 'whatsapp',
    source,
    destination: phone,
    message: JSON.stringify({ type: 'text', text: message }),
    'src.name': process.env.GUPSHUP_APP_NAME || 'TaxFlow',
  });
  const response = await fetch(process.env.GUPSHUP_API_URL || 'https://api.gupshup.io/sm/api/v1/msg', {
    method: 'POST',
    headers: { apikey: apiKey, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text || 'Gupshup WhatsApp send failed');
  return { provider: 'gupshup', response: text };
};

const sendViaInterakt = async ({ phone, message }) => {
  const token = process.env.INTERAKT_API_KEY;
  if (!token) throw new Error('Interakt credentials missing');
  const response = await fetch(process.env.INTERAKT_API_URL || 'https://api.interakt.ai/v1/public/message/', {
    method: 'POST',
    headers: { Authorization: `Basic ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      countryCode: process.env.DEFAULT_COUNTRY_CODE || '+91',
      phoneNumber: String(phone).replace(/^\+?91/, ''),
      type: 'Text',
      data: { message },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.message || 'Interakt WhatsApp send failed');
  return data;
};

const sendWhatsAppMessage = async ({ client, phone, type = 'general', message, clientId, templateId, clientDoc }) => {
  const provider = process.env.WHATSAPP_PROVIDER || 'log-only';
  const resolvedPhone = normalizePhone(phone || getClientPhone(clientDoc || {}));
  const safeClientName = client || clientDoc?.name || clientDoc?.company || 'Unknown';

  let providerResponse = null;
  let status = 'sent';
  let error = '';

  if (!resolvedPhone) {
    status = 'failed';
    error = 'Client phone number is missing. Add phone/mobile/WhatsApp number to client before sending WhatsApp automation.';
    providerResponse = { provider, skipped: true, reason: error };
  } else {
    try {
      if (provider === 'meta') providerResponse = await sendViaMeta({ phone: resolvedPhone, message });
      else if (provider === 'twilio') providerResponse = await sendViaTwilio({ phone: resolvedPhone, message });
      else if (provider === 'webjs') providerResponse = await sendViaWhatsAppWeb({ phone: resolvedPhone, message });
      else if (provider === 'gupshup') providerResponse = await sendViaGupshup({ phone: resolvedPhone, message });
      else if (provider === 'interakt') providerResponse = await sendViaInterakt({ phone: resolvedPhone, message });
      else providerResponse = { provider: 'log-only', message: 'Message logged but not sent. Set WHATSAPP_PROVIDER for live sending.' };
    } catch (err) {
      status = 'failed';
      error = err.message;
      providerResponse = { error };
    }
  }

  const record = await WhatsAppMessage.create({
    clientId,
    client: safeClientName,
    phone: resolvedPhone || 'N/A',
    type,
    message,
    status,
    templateId,
    provider,
    providerResponse,
    error,
  });
  return record;
};

module.exports = { sendWhatsAppMessage, renderTemplate, getClientPhone };
