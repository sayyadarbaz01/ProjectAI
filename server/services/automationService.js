const Client = require('../models/Client');
const GSTFiling = require('../models/GSTFiling');
const ITRFiling = require('../models/ITRFiling');
const Invoice = require('../models/Invoice');
const Document = require('../models/Document');
const Reminder = require('../models/Reminder');
const AutomationRule = require('../models/AutomationRule');
const AutomationLog = require('../models/AutomationLog');
const ComplianceCalendar = require('../models/ComplianceCalendar');
const ServiceTask = require('../models/ServiceTask');
const { sendWhatsAppMessage, renderTemplate } = require('./whatsappService');
const { getGSTDueDate, getITRDueDate, getCurrentAssessmentYear, getCurrentPeriod, toDateInput } = require('./dueDateService');

const defaultRules = [
  { name: 'Create GST cycle when GST client exists', triggerType: 'CLIENT_CREATED', actionType: 'CREATE_COMPLIANCE', appliesTo: ['GST'], channel: 'system' },
  { name: 'GST due reminder 7 days before', triggerType: 'DUE_DATE_BEFORE', actionType: 'SEND_REMINDER', appliesTo: ['GST'], daysBeforeDue: 7, channel: 'whatsapp', template: 'Hi {{client}}, your {{returnType}} for {{period}} is due on {{dueDate}}. Please share pending sales and purchase data.' },
  { name: 'ITR document request after case creation', triggerType: 'DOCS_PENDING', actionType: 'REQUEST_DOCUMENTS', appliesTo: ['ITR'], daysBeforeDue: 0, channel: 'whatsapp', template: 'Hi {{client}}, please upload pending ITR documents: Form 16, AIS/TIS, bank statement and investment proofs.' },
  { name: 'Payment follow-up after invoice overdue', triggerType: 'PAYMENT_OVERDUE', actionType: 'SEND_PAYMENT_FOLLOWUP', appliesTo: ['PAYMENT'], channel: 'whatsapp', template: 'Hi {{client}}, invoice {{invoiceNumber}} of ₹{{amount}} is overdue. Please complete payment.' },
  { name: 'Mark overdue after due date passed', triggerType: 'DUE_DATE_PASSED', actionType: 'MARK_OVERDUE', appliesTo: ['GST', 'ITR'], channel: 'system' },
  { name: 'Service task due reminder', triggerType: 'SERVICE_TASK_DUE', actionType: 'SEND_SERVICE_REMINDER', appliesTo: ['COMPANY_REGISTRATION', 'TDS', 'BOOKKEEPING', 'AUDIT', 'CONSULTATION'], daysBeforeDue: 3, channel: 'whatsapp', template: 'Hi {{client}}, {{serviceType}} task {{taskType}} is due on {{dueDate}}. Please share pending details.' },
  { name: 'Filing confirmation message', triggerType: 'FILING_FILED', actionType: 'SEND_CONFIRMATION', appliesTo: ['GST', 'ITR'], channel: 'whatsapp', template: 'Hi {{client}}, your {{returnType}} for {{period}} has been filed successfully.' },
];

const log = (payload) => AutomationLog.create(payload).catch(() => null);

const ensureDefaultRules = async () => {
  const count = await AutomationRule.countDocuments();
  if (!count) await AutomationRule.insertMany(defaultRules);
};

const inferITRType = (client) => {
  const services = (client.services || []).join(' ').toLowerCase();
  if (['Pvt Ltd', 'LLP', 'Partnership'].includes(client.businessType)) return 'ITR-3';
  if (services.includes('capital')) return 'ITR-2';
  if (services.includes('presumptive')) return 'ITR-4';
  return 'ITR-1';
};

const requiredDocumentsForITR = (itrType) => {
  const common = ['PAN', 'Aadhaar', 'BankStatement', 'AIS/TIS'];
  if (itrType === 'ITR-1') return [...common, 'Form16', 'InvestmentProof'];
  if (itrType === 'ITR-2') return [...common, 'CapitalGains', 'Form16'];
  if (itrType === 'ITR-3') return [...common, 'PnL', 'BalanceSheet', 'GSTData'];
  return [...common, 'BusinessReceipts', 'ExpenseSummary'];
};

const upsertGSTForClient = async (client, periodDate = new Date()) => {
  if (!client.gstNumber) return [];
  const period = getCurrentPeriod(periodDate);
  const returns = ['GSTR-1', 'GSTR-3B'];
  const created = [];
  for (const returnType of returns) {
    const dueDate = getGSTDueDate(returnType, periodDate);
    const filing = await GSTFiling.findOneAndUpdate(
      { clientId: client._id, returnType, period },
      {
        $setOnInsert: {
          clientId: client._id,
          client: client.name,
          gstNumber: client.gstNumber,
          period,
          returnType,
          dueDate: toDateInput(dueDate),
          frequency: client.gstFrequency || 'Monthly',
          status: 'pending',
          assignee: client.assignee,
        },
      },
      { upsert: true, new: true }
    );
    await ComplianceCalendar.findOneAndUpdate(
      { clientId: client._id, type: 'GST', returnType, period },
      { clientId: client._id, client: client.name, type: 'GST', returnType, period, dueDate, status: filing.status, sourceModel: 'GSTFiling', sourceId: filing._id },
      { upsert: true, new: true }
    );
    created.push(filing);
  }
  return created;
};

const upsertITRForClient = async (client) => {
  if (!(client.services || []).some((s) => String(s).toLowerCase().includes('itr') || String(s).toLowerCase().includes('income'))) return null;
  const ay = getCurrentAssessmentYear();
  const itrType = inferITRType(client);
  const dueDate = getITRDueDate(client.businessType);
  const requiredDocs = requiredDocumentsForITR(itrType);
  const receivedDocs = await Document.find({ clientId: client._id, status: 'verified' }).distinct('type');
  const missingDocs = requiredDocs.filter((d) => !receivedDocs.includes(d));
  const filing = await ITRFiling.findOneAndUpdate(
    { clientId: client._id, ay },
    {
      $setOnInsert: { clientId: client._id, client: client.name, ay, itrType, dueDate: toDateInput(dueDate), assignee: client.assignee, status: missingDocs.length ? 'docs_pending' : 'processing', documents: receivedDocs },
      $set: { documentsReceived: !missingDocs.length, notes: missingDocs.length ? `Missing: ${missingDocs.join(', ')}` : 'All required documents received.' },
    },
    { upsert: true, new: true }
  );
  await ComplianceCalendar.findOneAndUpdate(
    { clientId: client._id, type: 'ITR', returnType: itrType, period: ay },
    { clientId: client._id, client: client.name, type: 'ITR', returnType: itrType, period: ay, dueDate, status: filing.status, sourceModel: 'ITRFiling', sourceId: filing._id, automationNotes: filing.notes },
    { upsert: true, new: true }
  );
  return filing;
};

const createComplianceForAllClients = async () => {
  await ensureDefaultRules();
  const clients = await Client.find({ status: 'active' });
  let gst = 0; let itr = 0;
  for (const client of clients) {
    const gstItems = await upsertGSTForClient(client);
    gst += gstItems.length;
    const itrItem = await upsertITRForClient(client);
    itr += itrItem ? 1 : 0;
  }
  await log({ action: 'CREATE_COMPLIANCE', type: 'GST', status: 'success', message: `Generated/updated ${gst} GST and ${itr} ITR compliance items.` });
  return { gst, itr };
};

const markOverdueFilings = async () => {
  const today = toDateInput(new Date());
  const gst = await GSTFiling.updateMany({ dueDate: { $lt: today }, status: { $nin: ['filed', 'overdue'] } }, { status: 'overdue' });
  const itr = await ITRFiling.updateMany({ dueDate: { $lt: today }, status: { $nin: ['filed', 'completed', 'overdue'] } }, { status: 'overdue' });
  const serviceTasks = await ServiceTask.updateMany({ dueDate: { $lt: today }, status: { $nin: ['filed', 'completed', 'cancelled', 'overdue'] } }, { status: 'overdue' });
  await ComplianceCalendar.updateMany({ dueDate: { $lt: new Date() }, status: { $nin: ['filed', 'completed', 'overdue'] } }, { status: 'overdue', riskScore: 95 });
  await log({ action: 'MARK_OVERDUE', type: 'GST', status: 'success', message: `Marked overdue: GST ${gst.modifiedCount}, ITR ${itr.modifiedCount}, service tasks ${serviceTasks.modifiedCount}` });
  return { gst: gst.modifiedCount, itr: itr.modifiedCount, serviceTasks: serviceTasks.modifiedCount };
};

const sendDueDateReminders = async () => {
  const rules = await AutomationRule.find({ enabled: true, triggerType: 'DUE_DATE_BEFORE', actionType: 'SEND_REMINDER' });
  let sent = 0;
  for (const rule of rules) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + (rule.daysBeforeDue || 7));
    const date = toDateInput(targetDate);
    const filings = await GSTFiling.find({ dueDate: date, status: { $in: ['pending', 'processing'] } }).populate('clientId');
    for (const filing of filings) {
      const client = filing.clientId || {};
      const message = renderTemplate(rule.template, { client: filing.client, returnType: filing.returnType, period: filing.period, dueDate: filing.dueDate });
      await sendWhatsAppMessage({ client: filing.client, phone: client.phone, clientDoc: client, type: 'reminder', message, clientId: client._id });
      await Reminder.create({ title: `${filing.returnType} due reminder`, client: filing.client, clientId: client._id, dueDate: filing.dueDate, type: 'gst', priority: 'high', status: 'sent', channel: 'whatsapp', notes: message });
      sent += 1;
    }
  }
  await log({ action: 'SEND_REMINDER', type: 'GST', status: 'success', message: `Sent ${sent} due-date reminders.` });
  return { sent };
};

const sendDocumentPendingReminders = async () => {
  const filings = await ITRFiling.find({ status: 'docs_pending' }).populate('clientId');
  let sent = 0;
  for (const filing of filings) {
    const client = filing.clientId || {};
    const message = `Hi ${filing.client}, documents pending for ${filing.itrType} ${filing.ay}. ${filing.notes || ''}`;
    await sendWhatsAppMessage({ client: filing.client, phone: client.phone, clientDoc: client, type: 'document', message, clientId: client._id });
    sent += 1;
  }
  await log({ action: 'REQUEST_DOCUMENTS', type: 'ITR', status: 'success', message: `Sent ${sent} document pending reminders.` });
  return { sent };
};

const sendPaymentFollowups = async () => {
  const today = toDateInput(new Date());
  const invoices = await Invoice.find({ dueDate: { $lt: today }, status: { $in: ['pending', 'overdue'] } }).populate('clientId');
  let sent = 0;
  for (const invoice of invoices) {
    const client = invoice.clientId || {};
    await Invoice.updateOne({ _id: invoice._id }, { status: 'overdue' });
    const message = `Hi ${invoice.client}, invoice ${invoice.invoiceNumber} of ₹${invoice.total} is overdue. Please complete payment.`;
    await sendWhatsAppMessage({ client: invoice.client, phone: client.phone, clientDoc: client, type: 'payment', message, clientId: client._id });
    sent += 1;
  }
  await log({ action: 'SEND_PAYMENT_FOLLOWUP', type: 'PAYMENT', status: 'success', message: `Sent ${sent} payment follow-ups.` });
  return { sent };
};

const sendServiceTaskReminders = async () => {
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + 3);
  const date = toDateInput(targetDate);
  const tasks = await ServiceTask.find({ dueDate: date, status: { $in: ['pending', 'docs_pending', 'processing', 'review'] }, automationEnabled: true }).populate('clientId');
  let sent = 0;
  for (const task of tasks) {
    const client = task.clientId || {};
    const dueDate = task.dueDate ? toDateInput(task.dueDate) : '';
    const message = `Hi ${task.client}, ${task.serviceType} task ${task.taskType} is due on ${dueDate}. Please share pending details.`;
    await sendWhatsAppMessage({ client: task.client, phone: client.phone, clientDoc: client, type: 'service-task', message, clientId: client._id });
    await Reminder.create({ title: `${task.serviceType} reminder`, client: task.client, clientId: client._id, dueDate, type: 'service', priority: task.priority || 'medium', status: 'sent', channel: 'whatsapp', notes: message });
    sent += 1;
  }
  await log({ action: 'SEND_SERVICE_REMINDER', type: 'SERVICE_TASK', status: 'success', message: `Sent ${sent} service task reminders.` });
  return { sent };
};

const runDailyAutomation = async () => {
  const compliance = await createComplianceForAllClients();
  const overdue = await markOverdueFilings();
  const due = await sendDueDateReminders();
  const docs = await sendDocumentPendingReminders();
  const payments = await sendPaymentFollowups();
  const serviceReminders = await sendServiceTaskReminders();
  return { compliance, overdue, due, docs, payments, serviceReminders };
};

const getAutomationOverview = async () => {
  await ensureDefaultRules();
  const [rules, logs, calendar, stats] = await Promise.all([
    AutomationRule.find().sort({ createdAt: -1 }).lean(),
    AutomationLog.find().sort({ createdAt: -1 }).limit(20).lean(),
    ComplianceCalendar.find().sort({ dueDate: 1 }).limit(40).lean(),
    ComplianceCalendar.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  return { rules, logs, calendar, stats };
};

module.exports = { ensureDefaultRules, createComplianceForAllClients, runDailyAutomation, markOverdueFilings, sendDueDateReminders, sendDocumentPendingReminders, sendPaymentFollowups, sendServiceTaskReminders, getAutomationOverview, upsertGSTForClient, upsertITRForClient };
