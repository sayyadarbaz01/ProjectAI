const Client = require('../models/Client');
const GSTFiling = require('../models/GSTFiling');
const ITRFiling = require('../models/ITRFiling');
const AutomationLog = require('../models/AutomationLog');
const ServiceTask = require('../models/ServiceTask');
const ComplianceCalendar = require('../models/ComplianceCalendar');
const Document = require('../models/Document');
const Invoice = require('../models/Invoice');
const Reminder = require('../models/Reminder');
const PaymentTransaction = require('../models/PaymentTransaction');
const { WhatsAppMessage } = require('../models/WhatsApp');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { getPublicFileInfo, deleteLocalFile } = require('../services/fileStorageService');
const { assertWithinLimit, ownerFilterFor } = require('../services/usageLimitService');

const JSON_FIELDS = new Set(['services', 'complianceProfile', 'serviceProfile', 'automationSetup', 'documents', 'requiredDocuments']);
const DIRECT_AUTOMATION_FIELDS = new Set([
  'autoCreateGST', 'gstReturnType', 'gstPeriod', 'gstDueDate', 'gstStatus',
  'autoCreateITR', 'itrAssessmentYear', 'itrType', 'itrDueDate', 'itrStatus',
  'autoCreateServiceTasks', 'serviceTaskDefaults',
]);

const parseMaybeJSON = (value) => {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return value;
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
  try { return JSON.parse(trimmed); } catch { return value; }
};

const normalizeBody = (body = {}) => {
  const normalized = {};
  Object.entries(body).forEach(([key, value]) => {
    normalized[key] = JSON_FIELDS.has(key) || DIRECT_AUTOMATION_FIELDS.has(key) ? parseMaybeJSON(value) : value;
  });

  // FormData sends booleans as strings. Convert known switches.
  ['autoCreateGST', 'autoCreateITR', 'autoCreateServiceTasks'].forEach((key) => {
    if (normalized[key] === 'true') normalized[key] = true;
    if (normalized[key] === 'false') normalized[key] = false;
  });

  return normalized;
};

const stripClientOnlyPayload = (rawBody = {}) => {
  const body = normalizeBody(rawBody);
  const {
    automationSetup,
    autoCreateGST, gstReturnType, gstPeriod, gstDueDate, gstStatus,
    autoCreateITR, itrAssessmentYear, itrType, itrDueDate, itrStatus,
    autoCreateServiceTasks, serviceTaskDefaults,
    photo, aadhaarCard, panCard, otherDocuments,
    ...clientPayload
  } = body;

  // Keep backwards compatibility with older frontend fields.
  const derivedAutomationSetup = automationSetup || {
    createGST: Boolean(autoCreateGST),
    gst: { returnType: gstReturnType, period: gstPeriod, dueDate: gstDueDate, status: gstStatus },
    createITR: Boolean(autoCreateITR),
    itr: { ay: itrAssessmentYear, itrType, dueDate: itrDueDate, status: itrStatus },
    createServiceTasks: autoCreateServiceTasks !== undefined ? Boolean(autoCreateServiceTasks) : false,
    serviceTaskDefaults: serviceTaskDefaults || {},
  };

  return { clientPayload, automationSetup: derivedAutomationSetup || {} };
};

const toDateOrUndefined = (value) => (value ? new Date(value) : undefined);
const normalizeCalendarDate = (value) => (value ? new Date(value) : new Date());

const hasFile = (fileObj) => Boolean(fileObj?.url || fileObj?.filePath);
const documentLabel = (key) => ({ photo: 'Photo', aadhaarCard: 'Aadhaar Card', panCard: 'PAN Card' }[key] || key);

const calculateDocumentStatus = (documents = {}, requiredDocuments = ['photo', 'aadhaarCard', 'panCard']) => {
  const required = Array.isArray(requiredDocuments) && requiredDocuments.length ? requiredDocuments : ['photo', 'aadhaarCard', 'panCard'];
  const missingDocuments = required.filter((key) => !hasFile(documents?.[key]));
  const uploadedCount = required.length - missingDocuments.length;
  const documentStatus = missingDocuments.length === 0 ? 'completed' : uploadedCount > 0 ? 'partial' : 'pending';
  return { documentStatus, missingDocuments };
};

const buildClientFile = (file) => {
  const info = getPublicFileInfo(file);
  return {
    url: info.url,
    filePath: info.filePath,
    originalName: info.originalName,
    mimeType: info.mimetype,
    sizeBytes: info.sizeBytes,
    uploadedAt: new Date(),
  };
};

const addUploadedClientDocuments = async ({ req, client, existingClient }) => {
  const files = req.files || {};
  const nextDocuments = {
    photo: existingClient?.documents?.photo || {},
    aadhaarCard: existingClient?.documents?.aadhaarCard || {},
    panCard: existingClient?.documents?.panCard || {},
    others: Array.isArray(existingClient?.documents?.others) ? [...existingClient.documents.others] : [],
  };
  const createdDocuments = [];

  const savePrimary = async (field, docType) => {
    const file = files[field]?.[0];
    if (!file) return;

    if (nextDocuments[field]?.filePath) await deleteLocalFile(nextDocuments[field].filePath).catch(() => null);
    nextDocuments[field] = buildClientFile(file);

    await Document.findOneAndUpdate(
      { clientId: client._id, type: docType },
      {
        ownerId: req.user?._id,
        firmOwnerId: req.user?.firmOwnerId || req.user?._id,
        clientId: client._id,
        client: client.name,
        name: `${client.name} ${documentLabel(field)}`,
        type: docType,
        status: 'verified',
        uploadedBy: req.user?.name,
        channel: 'portal',
        filePath: nextDocuments[field].filePath,
        url: nextDocuments[field].url,
        originalName: nextDocuments[field].originalName,
        mimeType: nextDocuments[field].mimeType,
        sizeBytes: nextDocuments[field].sizeBytes,
        size: `${Math.round((nextDocuments[field].sizeBytes || 0) / 1024)} KB`,
        storage: 'local',
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).then((doc) => createdDocuments.push(doc));
  };

  await savePrimary('photo', 'Photo');
  await savePrimary('aadhaarCard', 'Aadhaar');
  await savePrimary('panCard', 'PAN');

  const otherFiles = files.otherDocuments || files.documents || [];
  const otherLabels = parseMaybeJSON(req.body.otherDocumentLabels) || [];
  for (const [index, file] of otherFiles.entries()) {
    const fileDoc = buildClientFile(file);
    const label = Array.isArray(otherLabels) ? (otherLabels[index] || file.originalname) : file.originalname;
    nextDocuments.others.push({ label, ...fileDoc });
    const doc = await Document.create({
      ownerId: req.user?._id,
      firmOwnerId: req.user?.firmOwnerId || req.user?._id,
      clientId: client._id,
      client: client.name,
      name: label,
      type: 'Other',
      status: 'verified',
      uploadedBy: req.user?.name,
      channel: 'portal',
      filePath: fileDoc.filePath,
      url: fileDoc.url,
      originalName: fileDoc.originalName,
      mimeType: fileDoc.mimeType,
      sizeBytes: fileDoc.sizeBytes,
      size: `${Math.round((fileDoc.sizeBytes || 0) / 1024)} KB`,
      storage: 'local',
    });
    createdDocuments.push(doc);
  }

  const requiredDocuments = parseMaybeJSON(req.body.requiredDocuments) || existingClient?.requiredDocuments || ['photo', 'aadhaarCard', 'panCard'];
  const status = calculateDocumentStatus(nextDocuments, requiredDocuments);
  return { nextDocuments, requiredDocuments, ...status, createdDocuments };
};

const syncClientNameToLinkedRecords = async (client) => {
  await Promise.all([
    GSTFiling.updateMany({ clientId: client._id }, { client: client.name, gstNumber: client.gstNumber || 'NA' }),
    ITRFiling.updateMany({ clientId: client._id }, { client: client.name }),
    ServiceTask.updateMany({ clientId: client._id }, { client: client.name }),
    ComplianceCalendar.updateMany({ clientId: client._id }, { client: client.name }),
    Document.updateMany({ clientId: client._id }, { client: client.name }),
    Invoice.updateMany({ clientId: client._id }, { client: client.name }),
    Reminder.updateMany({ clientId: client._id }, { client: client.name }),
    WhatsAppMessage.updateMany({ clientId: client._id }, { client: client.name, phone: client.phone || 'N/A' }),
  ]);
};

const serviceTypeToCalendarType = (serviceType) => ({
  'Company Registration': 'COMPANY_REGISTRATION',
  'TDS Return': 'TDS',
  Bookkeeping: 'BOOKKEEPING',
  Audit: 'AUDIT',
  Consultation: 'CONSULTATION',
}[serviceType] || 'CONSULTATION');

const defaultDocsForService = (serviceType) => {
  if (serviceType === 'Company Registration') return ['PAN', 'Aadhaar', 'Address Proof', 'Business Name Approval', 'DSC/KYC'];
  if (serviceType === 'TDS Return') return ['TAN', 'Challan', 'Deductee Details', 'Salary/Payment Register'];
  if (serviceType === 'Bookkeeping') return ['Bank Statement', 'Sales Invoices', 'Purchase Bills', 'Expense Proofs'];
  if (serviceType === 'Audit') return ['Trial Balance', 'Ledger', 'Financial Statements', 'GST/TDS Records'];
  if (serviceType === 'Consultation') return ['Issue Summary', 'Supporting Documents'];
  return [];
};

const createServiceTaskAndCalendar = async ({ req, client, serviceType, taskType, period, dueDate, status, priority, fee, notes }) => {
  const task = await ServiceTask.create({
    clientId: client._id,
    client: client.name,
    serviceType,
    taskType,
    period: period || '',
    dueDate: toDateOrUndefined(dueDate),
    status: status || 'pending',
    priority: priority || 'medium',
    fee: Number(fee || 0),
    assignee: client.assignee || '',
    documentsRequired: defaultDocsForService(serviceType),
    notes: notes || '',
  });

  if (dueDate) {
    await ComplianceCalendar.findOneAndUpdate(
      { clientId: client._id, type: serviceTypeToCalendarType(serviceType), returnType: taskType, period: period || 'Initial' },
      {
        ownerId: req.user?._id,
        firmOwnerId: req.user?.firmOwnerId || req.user?._id,
        clientId: client._id,
        client: client.name,
        type: serviceTypeToCalendarType(serviceType),
        returnType: taskType,
        period: period || 'Initial',
        dueDate: new Date(dueDate),
        status: task.status,
        sourceModel: 'ServiceTask',
        sourceId: task._id,
        automationNotes: notes || `${serviceType} workflow created from client onboarding.`,
      },
      { upsert: true, new: true }
    );
  }
  return task;
};

const createSelectedServiceTasks = async (req, client, setup = {}) => {
  if (!setup.createServiceTasks) return [];
  const services = client.services || [];
  const defaults = setup.serviceTaskDefaults || {};
  const created = [];

  if (services.includes('Company Registration')) {
    const cfg = defaults.companyRegistration || {};
    created.push(await createServiceTaskAndCalendar({ req, client, serviceType: 'Company Registration', taskType: cfg.registrationType || 'Private Limited Registration', period: cfg.period || 'Initial Incorporation', dueDate: cfg.dueDate || client.nextDue, status: cfg.status || 'docs_pending', priority: 'high', fee: cfg.fee || client.pendingFees, notes: 'Collect KYC, DSC, name approval, MOA/AOA and incorporation details.' }));
  }
  if (services.includes('TDS Return')) {
    const cfg = defaults.tds || {};
    created.push(await createServiceTaskAndCalendar({ req, client, serviceType: 'TDS Return', taskType: cfg.returnType || 'Form 24Q/26Q', period: cfg.period || 'Q1 FY 2026-27', dueDate: cfg.dueDate || client.nextDue, status: cfg.status || 'pending', priority: 'high', fee: cfg.fee, notes: 'Prepare TDS challan/deductee validation and return filing workflow.' }));
  }
  if (services.includes('Bookkeeping')) {
    const cfg = defaults.bookkeeping || {};
    created.push(await createServiceTaskAndCalendar({ req, client, serviceType: 'Bookkeeping', taskType: cfg.frequency || 'Monthly Bookkeeping', period: cfg.period || 'Current Month', dueDate: cfg.dueDate || client.nextDue, status: cfg.status || 'docs_pending', priority: 'medium', fee: cfg.fee, notes: 'Request bank statement, purchase/sales bills and expense proofs.' }));
  }
  if (services.includes('Audit')) {
    const cfg = defaults.audit || {};
    created.push(await createServiceTaskAndCalendar({ req, client, serviceType: 'Audit', taskType: cfg.auditType || 'Tax Audit', period: cfg.period || 'FY 2025-26', dueDate: cfg.dueDate || client.nextDue, status: cfg.status || 'docs_pending', priority: 'critical', fee: cfg.fee, notes: 'Prepare audit checklist, trial balance, ledger review and Form 3CD support.' }));
  }
  if (services.includes('Consultation')) {
    const cfg = defaults.consultation || {};
    created.push(await createServiceTaskAndCalendar({ req, client, serviceType: 'Consultation', taskType: cfg.topic || 'Tax Consultation', period: cfg.period || 'One-time', dueDate: cfg.dueDate || client.nextDue, status: cfg.status || 'pending', priority: 'medium', fee: cfg.fee, notes: cfg.notes || 'Schedule consultation and capture advisory notes.' }));
  }
  return created;
};

exports.getClients = asyncHandler(async (req, res) => {
  const { status, search, documentStatus, stage } = req.query;
  const filter = ownerFilterFor(req.user);
  if (stage === 'lead') filter.lifecycleStage = 'lead';
  if (stage === 'client') filter.$or = [{ lifecycleStage: 'client' }, { lifecycleStage: { $exists: false } }];
  if (status && status !== 'all') filter.status = status;
  if (documentStatus && documentStatus !== 'all') filter.documentStatus = documentStatus;
  const searchOr = search ? [
    { name: { $regex: search, $options: 'i' } },
    { company: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
    { gstNumber: { $regex: search, $options: 'i' } },
    { panNumber: { $regex: search, $options: 'i' } },
  ] : null;
  if (searchOr && filter.$or) {
    const stageOr = filter.$or;
    delete filter.$or;
    filter.$and = [{ $or: stageOr }, { $or: searchOr }];
  } else if (searchOr) {
    filter.$or = searchOr;
  }
  const clients = await Client.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: clients.length, data: clients });
});

exports.getClient = asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, ...ownerFilterFor(req.user) });
  if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
  res.json({ success: true, data: client });
});

exports.createClient = asyncHandler(async (req, res) => {
  const { clientPayload, automationSetup } = stripClientOnlyPayload(req.body);
  const uploadStatusSeed = calculateDocumentStatus(clientPayload.documents || {}, clientPayload.requiredDocuments);
  await assertWithinLimit({ user: req.user, feature: 'clients', increment: 1 });
  let client = await Client.create({ ...clientPayload, ownerId: req.user?._id, firmOwnerId: req.user?.firmOwnerId || req.user?._id, ...uploadStatusSeed });

  const uploadResult = await addUploadedClientDocuments({ req, client });
  if (req.files && Object.keys(req.files).length) {
    client = await Client.findByIdAndUpdate(client._id, {
      documents: uploadResult.nextDocuments,
      requiredDocuments: uploadResult.requiredDocuments,
      documentStatus: uploadResult.documentStatus,
      missingDocuments: uploadResult.missingDocuments,
    }, { new: true, runValidators: true });
  }

  const createdAutomationItems = [];
  if (automationSetup.createGST) {
    const gst = automationSetup.gst || {};
    const filing = await GSTFiling.create({
      clientId: client._id,
      client: client.name,
      gstNumber: client.gstNumber || client.gstin || 'NA',
      period: gst.period || 'April 2026',
      returnType: gst.returnType || 'GSTR-3B',
      status: gst.status || 'pending',
      dueDate: gst.dueDate || client.nextDue || '',
      assignee: client.assignee || '',
      frequency: client.gstFrequency || 'Monthly',
    });
    await ComplianceCalendar.findOneAndUpdate(
      { clientId: client._id, type: 'GST', returnType: filing.returnType, period: filing.period },
      { clientId: client._id, client: client.name, type: 'GST', returnType: filing.returnType, period: filing.period, dueDate: normalizeCalendarDate(filing.dueDate), status: filing.status, sourceModel: 'GSTFiling', sourceId: filing._id, automationNotes: 'GST workflow created from client onboarding.' },
      { upsert: true, new: true }
    );
    createdAutomationItems.push({ type: 'GST', id: filing._id, label: `${filing.returnType} ${filing.period}` });
  }

  if (automationSetup.createITR) {
    const itr = automationSetup.itr || {};
    const filing = await ITRFiling.create({
      clientId: client._id,
      client: client.name,
      ay: itr.ay || 'AY 2026-27',
      itrType: itr.itrType || 'ITR-3',
      status: itr.status || 'docs_pending',
      dueDate: itr.dueDate || client.nextDue || '',
      assignee: client.assignee || '',
      pendingFees: client.pendingFees || 0,
      documentsReceived: client.documentStatus === 'completed',
    });
    await ComplianceCalendar.findOneAndUpdate(
      { clientId: client._id, type: 'ITR', returnType: filing.itrType, period: filing.ay },
      { clientId: client._id, client: client.name, type: 'ITR', returnType: filing.itrType, period: filing.ay, dueDate: normalizeCalendarDate(filing.dueDate), status: filing.status, sourceModel: 'ITRFiling', sourceId: filing._id, automationNotes: 'ITR workflow created from client onboarding.' },
      { upsert: true, new: true }
    );
    createdAutomationItems.push({ type: 'ITR', id: filing._id, label: `${filing.itrType} ${filing.ay}` });
  }

  const serviceTasks = await createSelectedServiceTasks(req, client, automationSetup);
  for (const task of serviceTasks) createdAutomationItems.push({ type: task.serviceType, id: task._id, label: `${task.taskType} ${task.period || ''}`.trim() });

  if (createdAutomationItems.length) {
    await AutomationLog.create({ clientId: client._id, type: createdAutomationItems.some(item => item.type === 'GST') ? 'GST' : 'ITR', action: 'CREATE_AUTOMATION_TEST_FILINGS', status: 'success', message: `Created ${createdAutomationItems.length} automation item(s) for ${client.name}`, metadata: { clientId: client._id, createdAutomationItems } });
  }

  res.status(201).json({ success: true, data: client, automation: createdAutomationItems, uploadedDocuments: uploadResult.createdDocuments || [] });
});

exports.updateClient = asyncHandler(async (req, res) => {
  const existingClient = await Client.findOne({ _id: req.params.id, ...ownerFilterFor(req.user) });
  if (!existingClient) return res.status(404).json({ success: false, message: 'Client not found' });

  const { clientPayload } = stripClientOnlyPayload(req.body);
  const uploadResult = await addUploadedClientDocuments({ req, client: existingClient, existingClient });

  const mergedDocuments = (req.files && Object.keys(req.files).length) ? uploadResult.nextDocuments : (clientPayload.documents || existingClient.documents);
  const requiredDocuments = clientPayload.requiredDocuments || uploadResult.requiredDocuments || existingClient.requiredDocuments;
  const docStatus = calculateDocumentStatus(mergedDocuments, requiredDocuments);

  const client = await Client.findByIdAndUpdate(req.params.id, {
    ...clientPayload,
    documents: mergedDocuments,
    requiredDocuments,
    documentStatus: docStatus.documentStatus,
    missingDocuments: docStatus.missingDocuments,
  }, { new: true, runValidators: true });

  await syncClientNameToLinkedRecords(client);
  await ITRFiling.updateMany({ clientId: client._id }, { documentsReceived: client.documentStatus === 'completed' });
  res.json({ success: true, data: client, uploadedDocuments: uploadResult.createdDocuments || [] });
});

exports.deleteClient = asyncHandler(async (req, res) => {
  const client = await Client.findOneAndDelete({ _id: req.params.id, ...ownerFilterFor(req.user) });
  if (!client) return res.status(404).json({ success: false, message: 'Client not found' });

  const invoiceIds = await Invoice.find({ clientId: client._id }).distinct('_id');
  const documents = await Document.find({ clientId: client._id });
  for (const doc of documents) await deleteLocalFile(doc.filePath).catch(() => null);
  for (const key of ['photo', 'aadhaarCard', 'panCard']) await deleteLocalFile(client.documents?.[key]?.filePath).catch(() => null);
  for (const doc of client.documents?.others || []) await deleteLocalFile(doc.filePath).catch(() => null);

  await Promise.all([
    GSTFiling.deleteMany({ clientId: client._id }),
    ITRFiling.deleteMany({ clientId: client._id }),
    ServiceTask.deleteMany({ clientId: client._id }),
    ComplianceCalendar.deleteMany({ clientId: client._id }),
    AutomationLog.deleteMany({ clientId: client._id }),
    Document.deleteMany({ clientId: client._id }),
    Invoice.deleteMany({ clientId: client._id }),
    Reminder.deleteMany({ clientId: client._id }),
    WhatsAppMessage.deleteMany({ clientId: client._id }),
    PaymentTransaction.deleteMany({ invoiceId: { $in: invoiceIds } }),
  ]);

  res.json({ success: true, message: 'Client and linked tax automation records deleted successfully' });
});
