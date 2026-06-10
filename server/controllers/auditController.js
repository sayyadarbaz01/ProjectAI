const AuditLog = require('../models/AuditLog');
const { asyncHandler } = require('../middleware/errorMiddleware');

exports.listAuditLogs = asyncHandler(async (req, res) => {
  const { resource, action, userId } = req.query;
  const filter = {};
  if (resource) filter.resource = resource;
  if (action) filter.action = action;
  if (userId) filter.userId = userId;
  const data = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, data });
});
