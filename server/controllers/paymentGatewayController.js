const Invoice = require('../models/Invoice');
const PaymentTransaction = require('../models/PaymentTransaction');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { createPaymentOrder, verifyPayment } = require('../services/paymentGatewayService');
const { writeAuditLog } = require('../services/auditService');

exports.createOrder = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.invoiceId);
  if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
  const tx = await createPaymentOrder(invoice);
  await writeAuditLog({ req, action: 'PAYMENT_ORDER_CREATED', resource: 'Invoice', resourceId: invoice._id, after: tx });
  res.status(201).json({ success: true, data: tx });
});

exports.verify = asyncHandler(async (req, res) => {
  const result = await verifyPayment(req.body);
  await writeAuditLog({ req, action: 'PAYMENT_VERIFIED', resource: 'PaymentTransaction', resourceId: result.transaction?._id, after: result });
  res.json({ success: true, data: result });
});

exports.webhook = asyncHandler(async (req, res) => {
  // Generic webhook endpoint. Map provider-specific payloads here.
  await PaymentTransaction.create({
    invoiceId: req.body.invoiceId,
    provider: req.body.provider || process.env.PAYMENT_PROVIDER || 'log-only',
    providerOrderId: req.body.providerOrderId || req.body.order_id || `webhook_${Date.now()}`,
    providerPaymentId: req.body.providerPaymentId || req.body.payment_id,
    amount: req.body.amount || 0,
    status: req.body.status || 'paid',
    rawResponse: req.body,
  });
  res.json({ success: true, message: 'Webhook received' });
});

exports.listTransactions = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const data = await PaymentTransaction.find(filter).populate('invoiceId').sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data });
});
