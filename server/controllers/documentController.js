const Document = require('../models/Document');
const Client = require('../models/Client');
const KnowledgeChunk = require('../models/KnowledgeChunk');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { getPublicFileInfo, deleteLocalFile } = require('../services/fileStorageService');
const { extractText } = require('../services/ocrService');
const { classifyDocument } = require('../services/documentClassifierService');
const { createEmbedding } = require('../services/aiService');
const { writeAuditLog } = require('../services/auditService');
const { assertWithinLimit, ownerFilterFor } = require('../services/usageLimitService');

const primaryDocFieldByType = {
  Photo: 'photo',
  Aadhaar: 'aadhaarCard',
  PAN: 'panCard',
};

const hasFile = (fileObj) => Boolean(fileObj?.url || fileObj?.filePath);

const calculateDocumentStatus = (documents = {}, requiredDocuments = ['photo', 'aadhaarCard', 'panCard']) => {
  const required = Array.isArray(requiredDocuments) && requiredDocuments.length ? requiredDocuments : ['photo', 'aadhaarCard', 'panCard'];
  const missingDocuments = required.filter((key) => !hasFile(documents?.[key]));
  const uploadedCount = required.length - missingDocuments.length;
  return {
    documentStatus: missingDocuments.length === 0 ? 'completed' : uploadedCount > 0 ? 'partial' : 'pending',
    missingDocuments,
  };
};

const syncPrimaryDocumentToClient = async (doc) => {
  const field = primaryDocFieldByType[doc.type];
  if (!field || !doc.clientId || !doc.url) return;
  const client = await Client.findById(doc.clientId);
  if (!client) return;

  const nextDocuments = {
    photo: client.documents?.photo || {},
    aadhaarCard: client.documents?.aadhaarCard || {},
    panCard: client.documents?.panCard || {},
    others: Array.isArray(client.documents?.others) ? client.documents.others : [],
  };

  nextDocuments[field] = {
    url: doc.url,
    filePath: doc.filePath,
    originalName: doc.originalName || doc.name,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    uploadedAt: new Date(),
  };

  const status = calculateDocumentStatus(nextDocuments, client.requiredDocuments);
  await Client.findByIdAndUpdate(client._id, {
    documents: nextDocuments,
    documentStatus: status.documentStatus,
    missingDocuments: status.missingDocuments,
  }, { new: true, runValidators: true });
};

const clearPrimaryDocumentFromClient = async (doc) => {
  const field = primaryDocFieldByType[doc.type];
  if (!field || !doc.clientId) return;
  const client = await Client.findById(doc.clientId);
  if (!client) return;

  // Only clear the client KYC field when it points to the same file being deleted.
  if (client.documents?.[field]?.url && client.documents[field].url !== doc.url) return;

  const nextDocuments = {
    photo: client.documents?.photo || {},
    aadhaarCard: client.documents?.aadhaarCard || {},
    panCard: client.documents?.panCard || {},
    others: Array.isArray(client.documents?.others) ? client.documents.others : [],
  };
  nextDocuments[field] = {};

  const status = calculateDocumentStatus(nextDocuments, client.requiredDocuments);
  await Client.findByIdAndUpdate(client._id, {
    documents: nextDocuments,
    documentStatus: status.documentStatus,
    missingDocuments: status.missingDocuments,
  }, { new: true, runValidators: true });
};

exports.getDocuments = asyncHandler(async (req, res) => {
  const { status, clientId, search, type } = req.query;
  const filter = ownerFilterFor(req.user);
  if (status && status !== 'all') filter.status = status;
  if (clientId) filter.clientId = clientId;
  if (type && type !== 'all') filter.type = type;
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { client: { $regex: search, $options: 'i' } },
    { ocrText: { $regex: search, $options: 'i' } },
  ];
  const documents = await Document.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: documents.length, data: documents });
});

exports.getDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, ...ownerFilterFor(req.user) });
  if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
  res.json({ success: true, data: doc });
});

exports.createDocument = asyncHandler(async (req, res) => {
  await assertWithinLimit({ user: req.user, feature: 'ocr', increment: 1 });
  const doc = await Document.create({ ...req.body, ownerId: req.user?._id, firmOwnerId: req.user?.firmOwnerId || req.user?._id });
  await syncPrimaryDocumentToClient(doc);
  await writeAuditLog({ req, action: 'DOCUMENT_CREATED', resource: 'Document', resourceId: doc._id, after: doc });
  res.status(201).json({ success: true, data: doc });
});

exports.uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Please attach a file.' });
  await assertWithinLimit({ user: req.user, feature: 'ocr', increment: 1 });
  const fileInfo = getPublicFileInfo(req.file);
  const ocr = await extractText(req.file);
  const classification = classifyDocument({ filename: req.file.originalname, text: ocr.text, mimetype: req.file.mimetype });

  const requestedType = req.body.type && req.body.type !== 'Other' ? req.body.type : classification.type;
  const payload = {
    ownerId: req.user?._id,
    firmOwnerId: req.user?.firmOwnerId || req.user?._id,
    clientId: req.body.clientId || undefined,
    client: req.body.client || 'Unassigned Client',
    name: req.body.name || req.file.originalname,
    type: requestedType || 'Other',
    uploadedBy: req.user?.name || req.body.uploadedBy,
    channel: req.body.channel || 'portal',
    status: req.body.status || (classification.confidence >= 80 ? 'verified' : 'pending'),
    filing: req.body.filing,
    filePath: fileInfo.filePath,
    url: fileInfo.url,
    originalName: fileInfo.originalName,
    mimeType: fileInfo.mimetype,
    sizeBytes: fileInfo.sizeBytes,
    size: `${Math.round(fileInfo.sizeBytes / 1024)} KB`,
    storage: fileInfo.storage,
    ocrText: ocr.text,
    ocrProvider: ocr.provider,
    aiClassification: classification,
  };

  let doc;
  if (req.body.replaceDocumentId) {
    const old = await Document.findById(req.body.replaceDocumentId);
    if (old?.filePath) await deleteLocalFile(old.filePath).catch(() => null);
    doc = await Document.findByIdAndUpdate(req.body.replaceDocumentId, payload, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ success: false, message: 'Document to replace not found' });
  } else {
    doc = await Document.create(payload);
  }

  await syncPrimaryDocumentToClient(doc);

  if (ocr.text) {
    const embedding = await createEmbedding(ocr.text).catch(() => []);
    await KnowledgeChunk.create({
      title: `Document: ${doc.name}`,
      source: `document:${doc._id}`,
      sourceType: 'document',
      text: ocr.text.slice(0, 30000),
      tags: ['document', doc.type, doc.client].filter(Boolean),
      embedding,
      clientId: doc.clientId || undefined,
      documentId: doc._id,
      ownerId: req.user?.firmOwnerId || req.user?._id,
      firmOwnerId: req.user?.firmOwnerId || req.user?._id,
      createdBy: req.user?._id,
      metadata: {
        documentType: doc.type,
        fileName: doc.originalName || doc.name,
        provider: ocr.provider,
      },
    });
  }

  await writeAuditLog({ req, action: req.body.replaceDocumentId ? 'DOCUMENT_REPLACED' : 'DOCUMENT_UPLOADED', resource: 'Document', resourceId: doc._id, after: doc, meta: { classification } });
  res.status(req.body.replaceDocumentId ? 200 : 201).json({ success: true, data: doc });
});

exports.updateDocument = asyncHandler(async (req, res) => {
  const before = await Document.findOne({ _id: req.params.id, ...ownerFilterFor(req.user) }).lean();
  const doc = await Document.findOneAndUpdate({ _id: req.params.id, ...ownerFilterFor(req.user) }, req.body, { new: true, runValidators: true });
  if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
  await syncPrimaryDocumentToClient(doc);
  await writeAuditLog({ req, action: 'DOCUMENT_UPDATED', resource: 'Document', resourceId: doc._id, before, after: doc });
  res.json({ success: true, data: doc });
});

exports.deleteDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOneAndDelete({ _id: req.params.id, ...ownerFilterFor(req.user) });
  if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
  await deleteLocalFile(doc.filePath);
  await clearPrimaryDocumentFromClient(doc);
  await writeAuditLog({ req, action: 'DOCUMENT_DELETED', resource: 'Document', resourceId: doc._id, before: doc });
  res.json({ success: true, message: 'Document deleted successfully' });
});
