const Invoice = require('../models/Invoice');
const { asyncHandler } = require('../middleware/errorMiddleware');

exports.getInvoices = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (search) filter.$or = [
    { client: { $regex: search, $options: 'i' } },
    { invoiceNumber: { $regex: search, $options: 'i' } },
    { service: { $regex: search, $options: 'i' } },
  ];
  const invoices = await Invoice.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: invoices.length, data: invoices });
});

exports.getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
  res.json({ success: true, data: invoice });
});

exports.createInvoice = asyncHandler(async (req, res) => {
  if (!req.body.total && req.body.amount) {
    const gst = req.body.gst || Math.round(req.body.amount * 0.18);
    req.body.gst = gst;
    req.body.total = req.body.amount + gst;
  }
  const invoice = await Invoice.create(req.body);
  res.status(201).json({ success: true, data: invoice });
});

exports.updateInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
  res.json({ success: true, data: invoice });
});

exports.deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findByIdAndDelete(req.params.id);
  if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
  res.json({ success: true, message: 'Invoice deleted successfully' });
});
