const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, unique: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    client: { type: String, required: true },
    service: { type: String, required: true },
    amount: { type: Number, required: true },
    gst: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ['draft', 'pending', 'paid', 'overdue', 'cancelled'],
      default: 'draft',
    },
    date: { type: String },
    dueDate: { type: String },
    upiLink: { type: String },
    notes: { type: String },
    paymentStatus: { type: String, enum: ['not_created', 'created', 'paid', 'failed'], default: 'not_created' },
    paymentProvider: { type: String },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTransaction' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

// Auto-generate invoice number before saving
// Promise-based middleware avoids "next is not a function" with Mongoose 8.
invoiceSchema.pre('save', async function () {
  if (!this.invoiceNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Invoice').countDocuments();
    this.invoiceNumber = `INV-${year}-${String(count + 1).padStart(3, '0')}`;
  }
});

module.exports = mongoose.model('Invoice', invoiceSchema);
