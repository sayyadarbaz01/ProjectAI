const GSTFiling = require('../models/GSTFiling');
const { asyncHandler } = require('../middleware/errorMiddleware');

exports.getGSTFilings = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (search) filter.$or = [
    { client: { $regex: search, $options: 'i' } },
    { gstNumber: { $regex: search, $options: 'i' } },
  ];
  const filings = await GSTFiling.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: filings.length, data: filings });
});

exports.getGSTFiling = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findById(req.params.id);
  if (!filing) return res.status(404).json({ success: false, message: 'GST filing not found' });
  res.json({ success: true, data: filing });
});

exports.createGSTFiling = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.create(req.body);
  res.status(201).json({ success: true, data: filing });
});

exports.updateGSTFiling = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!filing) return res.status(404).json({ success: false, message: 'GST filing not found' });
  res.json({ success: true, data: filing });
});

exports.deleteGSTFiling = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findByIdAndDelete(req.params.id);
  if (!filing) return res.status(404).json({ success: false, message: 'GST filing not found' });
  res.json({ success: true, message: 'GST filing deleted successfully' });
});
