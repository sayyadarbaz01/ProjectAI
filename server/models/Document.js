const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    firmOwnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    client: { type: String, required: true },
    name: { type: String, required: true },
    type: {
      type: String,
      enum: ['Photo', 'Aadhaar', 'PAN', 'Form16', 'BankStatement', 'GSTData', 'KYC', 'CapitalGains', 'SalarySlip', 'Invoice', 'PnL', 'BalanceSheet', 'Other'],
      default: 'Other',
    },
    size: { type: String },
    uploadedBy: { type: String },
    channel: { type: String, enum: ['portal', 'whatsapp', 'email'], default: 'portal' },
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    filing: { type: String },
    filePath: { type: String },
    url: { type: String },
    originalName: { type: String },
    mimeType: { type: String },
    sizeBytes: { type: Number },
    storage: { type: String, default: 'local' },
    ocrText: { type: String },
    ocrProvider: { type: String },
    aiClassification: {
      type: { type: String },
      confidence: { type: Number },
      reason: { type: String },
    },
    verificationNotes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Document', documentSchema);
