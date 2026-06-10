const Client = require('../models/Client');
const Document = require('../models/Document');
const { WhatsAppMessage } = require('../models/WhatsApp');
const KnowledgeChunk = require('../models/KnowledgeChunk');

const PLAN_LIMITS = {
  FounderMVP: {
    label: 'Founder MVP',
    priceMonthly: 0,
    priceYearly: 0,
    maxClients: 10,
    maxStaffUsers: 1,
    storageMB: 500,
    whatsappMessagesPerMonth: 100,
    aiAnswersPerMonth: 100,
    ocrPagesPerMonth: 100,
  },
  Starter: {
    label: 'Starter CA',
    priceMonthly: 499,
    priceYearly: 4999,
    maxClients: 25,
    maxStaffUsers: 1,
    storageMB: 500,
    whatsappMessagesPerMonth: 100,
    aiAnswersPerMonth: 100,
    ocrPagesPerMonth: 100,
  },
  Growth: {
    label: 'Growth CA',
    priceMonthly: 999,
    priceYearly: 9999,
    maxClients: 50,
    maxStaffUsers: 3,
    storageMB: 2048,
    whatsappMessagesPerMonth: 500,
    aiAnswersPerMonth: 500,
    ocrPagesPerMonth: 500,
  },
  Pro: {
    label: 'Pro CA',
    priceMonthly: 2499,
    priceYearly: 24999,
    maxClients: 200,
    maxStaffUsers: 8,
    storageMB: 10240,
    whatsappMessagesPerMonth: 5000,
    aiAnswersPerMonth: 2000,
    ocrPagesPerMonth: 3000,
  },
  Enterprise: {
    label: 'Enterprise CA',
    priceMonthly: 4999,
    priceYearly: 59999,
    maxClients: 500,
    maxStaffUsers: 15,
    storageMB: 51200,
    whatsappMessagesPerMonth: 15000,
    aiAnswersPerMonth: 10000,
    ocrPagesPerMonth: 10000,
  },
};

const normalizePlan = (plan) => PLAN_LIMITS[plan] ? plan : 'FounderMVP';
const getPlanLimits = (plan) => PLAN_LIMITS[normalizePlan(plan)];

const startOfMonth = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
};

const ownerFilterFor = (user) => {
  if (!user) return {};
  if (['Admin', 'Manager'].includes(user.role)) return {};
  return { ownerId: user._id };
};

const getUsageForUser = async (user) => {
  const since = startOfMonth();
  const ownerFilter = ownerFilterFor(user);
  const [clients, docs, whatsappMessages, aiAnswers] = await Promise.all([
    Client.countDocuments(ownerFilter),
    Document.find(ownerFilter).select('sizeBytes').lean(),
    WhatsAppMessage.countDocuments({ ...ownerFilter, createdAt: { $gte: since } }),
    KnowledgeChunk.countDocuments({ createdBy: user?._id, createdAt: { $gte: since }, tags: 'ai-answer' }),
  ]);

  const storageMB = Math.round((docs.reduce((sum, doc) => sum + Number(doc.sizeBytes || 0), 0) / (1024 * 1024)) * 100) / 100;
  return { clients, storageMB, whatsappMessages, aiAnswers, ocrPages: docs.length };
};

const assertWithinLimit = async ({ user, feature, increment = 1 }) => {
  const limits = getPlanLimits(user?.plan);
  const usage = await getUsageForUser(user);
  const map = {
    clients: ['clients', 'maxClients'],
    storageMB: ['storageMB', 'storageMB'],
    whatsapp: ['whatsappMessages', 'whatsappMessagesPerMonth'],
    ai: ['aiAnswers', 'aiAnswersPerMonth'],
    ocr: ['ocrPages', 'ocrPagesPerMonth'],
  };
  const [usageKey, limitKey] = map[feature] || [];
  if (!usageKey) return { ok: true, usage, limits };
  if (Number(usage[usageKey] || 0) + Number(increment || 0) > Number(limits[limitKey] || 0)) {
    const err = new Error(`Your ${limits.label} plan limit is over for ${feature}. Please upgrade plan.`);
    err.statusCode = 403;
    err.usage = usage;
    err.limits = limits;
    throw err;
  }
  return { ok: true, usage, limits };
};

module.exports = { PLAN_LIMITS, getPlanLimits, getUsageForUser, assertWithinLimit, ownerFilterFor };
