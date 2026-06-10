const ITRFiling = require('../models/ITRFiling');
const { asyncHandler } = require('../middleware/errorMiddleware');

exports.getITRFilings = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (search) filter.client = { $regex: search, $options: 'i' };
  const filings = await ITRFiling.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: filings.length, data: filings });
});

exports.getITRFiling = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findById(req.params.id);
  if (!filing) return res.status(404).json({ success: false, message: 'ITR filing not found' });
  res.json({ success: true, data: filing });
});

exports.createITRFiling = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.create(req.body);
  res.status(201).json({ success: true, data: filing });
});

exports.updateITRFiling = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!filing) return res.status(404).json({ success: false, message: 'ITR filing not found' });
  res.json({ success: true, data: filing });
});

exports.deleteITRFiling = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findByIdAndDelete(req.params.id);
  if (!filing) return res.status(404).json({ success: false, message: 'ITR filing not found' });
  res.json({ success: true, message: 'ITR filing deleted successfully' });
});
