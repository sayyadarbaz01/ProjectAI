let webClient = null;
let latestQr = '';
let latestQrDataUrl = '';
let ready = false;
let initializing = false;
let lastError = '';
let lastEvent = 'not-started';
let startedAt = null;

const normalizePhoneForWeb = (phone = '') => {
  const digits = String(phone).replace(/[^0-9]/g, '');
  if (!digits) throw new Error('Phone number is required. Use country code, for example +919876543210.');
  return `${digits}@c.us`;
};

const loadDependencies = () => {
  try {
    const { Client, LocalAuth } = require('whatsapp-web.js');
    const qrcodeTerminal = require('qrcode-terminal');
    const QRCode = require('qrcode');
    return { Client, LocalAuth, qrcodeTerminal, QRCode };
  } catch (err) {
    throw new Error('whatsapp-web.js provider dependencies missing. Run inside server: npm install whatsapp-web.js qrcode qrcode-terminal');
  }
};

const initWebClient = async () => {
  if (ready && webClient) return getWebStatus();
  if (initializing && webClient) return getWebStatus();

  const { Client, LocalAuth, qrcodeTerminal, QRCode } = loadDependencies();
  initializing = true;
  lastError = '';
  lastEvent = 'initializing';
  startedAt = startedAt || new Date();

  webClient = new Client({
    authStrategy: new LocalAuth({ clientId: process.env.WHATSAPP_WEBJS_CLIENT_ID || 'taxflow-local' }),
    puppeteer: {
      headless: String(process.env.WHATSAPP_WEBJS_HEADLESS || 'true') !== 'false',
      executablePath: process.env.WHATSAPP_WEBJS_CHROME_PATH || undefined,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    },
  });

  webClient.on('qr', async (qr) => {
    latestQr = qr;
    latestQrDataUrl = await QRCode.toDataURL(qr);
    ready = false;
    initializing = true;
    lastEvent = 'qr';
    console.log('\n[TaxFlow WhatsApp Web] Scan this QR from WhatsApp > Linked devices:\n');
    qrcodeTerminal.generate(qr, { small: true });
  });

  webClient.on('authenticated', () => {
    lastEvent = 'authenticated';
    console.log('[TaxFlow WhatsApp Web] Authenticated. Waiting for ready event...');
  });

  webClient.on('ready', () => {
    ready = true;
    initializing = false;
    latestQr = '';
    latestQrDataUrl = '';
    lastEvent = 'ready';
    console.log('[TaxFlow WhatsApp Web] Client is ready. Local WhatsApp sending enabled.');
  });

  webClient.on('auth_failure', (msg) => {
    ready = false;
    initializing = false;
    lastError = msg || 'WhatsApp Web authentication failed';
    lastEvent = 'auth_failure';
    console.error('[TaxFlow WhatsApp Web] Auth failure:', lastError);
  });

  webClient.on('disconnected', (reason) => {
    ready = false;
    initializing = false;
    webClient = null;
    latestQr = '';
    latestQrDataUrl = '';
    lastEvent = 'disconnected';
    lastError = reason || '';
    console.warn('[TaxFlow WhatsApp Web] Disconnected:', reason);
  });

  webClient.initialize().catch((err) => {
    ready = false;
    initializing = false;
    lastError = err.message;
    lastEvent = 'initialize_failed';
    console.error('[TaxFlow WhatsApp Web] Initialize failed:', err.message);
  });

  return getWebStatus();
};

const getWebStatus = () => ({
  provider: 'webjs',
  ready,
  initializing,
  latestQr,
  latestQrDataUrl,
  lastError,
  lastEvent,
  startedAt,
  message: ready
    ? 'WhatsApp Web is ready. Messages will be sent from the linked phone number.'
    : initializing
      ? 'WhatsApp Web is starting. Scan QR when available.'
      : 'WhatsApp Web is not started.',
});

const sendViaWhatsAppWeb = async ({ phone, message }) => {
  if (!webClient || !ready) {
    await initWebClient();
    throw new Error('WhatsApp Web is not ready yet. Open /api/whatsapp/web/status and scan the QR code first.');
  }
  const chatId = normalizePhoneForWeb(phone);
  const sent = await webClient.sendMessage(chatId, message);
  return {
    provider: 'webjs',
    status: 'sent',
    to: phone,
    chatId,
    messageId: sent?.id?._serialized || sent?.id || null,
  };
};

const logoutWebClient = async () => {
  if (!webClient) return getWebStatus();
  try {
    await webClient.logout();
    await webClient.destroy();
  } catch (err) {
    lastError = err.message;
  }
  webClient = null;
  ready = false;
  initializing = false;
  latestQr = '';
  latestQrDataUrl = '';
  lastEvent = 'logged_out';
  return getWebStatus();
};

module.exports = { initWebClient, getWebStatus, sendViaWhatsAppWeb, logoutWebClient };
