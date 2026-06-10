const mongoose = require('mongoose');

const clientFileSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    filePath: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    sizeBytes: { type: Number, default: 0 },
    uploadedAt: { type: Date },
  },
  { _id: false }
);

const otherClientDocumentSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Other Document' },
    url: { type: String, default: '' },
    filePath: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    sizeBytes: { type: Number, default: 0 },
    uploadedAt: { type: Date },
  },
  { _id: true }
);

const clientSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    firmOwnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    lifecycleStage: { type: String, enum: ['lead', 'client'], default: 'client', index: true },
    gstNumber: { type: String, trim: true },
    gstin: { type: String, trim: true },
    aadhaarNumber: { type: String, trim: true },
    panNumber: { type: String, trim: true },
    services: [{ type: String }],
    totalRevenue: { type: Number, default: 0 },
    lastFiled: { type: String },
    nextDue: { type: String },
    assignee: { type: String },
    businessType: {
      type: String,
      enum: ['Individual', 'Business', 'Company', 'Proprietorship', 'Partnership', 'Pvt Ltd', 'LLP', 'Other'],
      default: 'Individual',
    },
    clientType: { type: String, enum: ['Individual', 'Business', 'Company'], default: 'Individual' },
    pendingFees: { type: Number, default: 0 },
    gstFrequency: { type: String, enum: ['Monthly', 'Quarterly', 'Annual'], default: 'Monthly' },

    // Client KYC / document status used by dashboard cards, client cards and tabs.
    documents: {
      photo: { type: clientFileSchema, default: () => ({}) },
      aadhaarCard: { type: clientFileSchema, default: () => ({}) },
      panCard: { type: clientFileSchema, default: () => ({}) },
      others: { type: [otherClientDocumentSchema], default: [] },
    },
    requiredDocuments: {
      type: [String],
      default: ['photo', 'aadhaarCard', 'panCard'],
    },
    documentStatus: {
      type: String,
      enum: ['pending', 'partial', 'completed'],
      default: 'pending',
    },
    missingDocuments: { type: [String], default: ['photo', 'aadhaarCard', 'panCard'] },

    complianceProfile: {
      itrEnabled: { type: Boolean, default: false },
      gstEnabled: { type: Boolean, default: false },
      tdsEnabled: { type: Boolean, default: false },
      advanceTaxEnabled: { type: Boolean, default: false },
      companyRegistrationEnabled: { type: Boolean, default: false },
      bookkeepingEnabled: { type: Boolean, default: false },
      auditEnabled: { type: Boolean, default: false },
      consultationEnabled: { type: Boolean, default: false },
    },
    serviceProfile: {
      companyRegistrationType: { type: String, default: '' },
      tdsReturnType: { type: String, default: '' },
      bookkeepingFrequency: { type: String, default: '' },
      auditType: { type: String, default: '' },
      consultationTopic: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Client', clientSchema);
