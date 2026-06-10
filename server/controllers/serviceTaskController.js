const ServiceTask = require('../models/ServiceTask');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { ownerFilterFor } = require('../services/usageLimitService');

exports.getServiceTasks = asyncHandler(async (req, res) => {
  const filter = ownerFilterFor(req.user);
  if (req.query.clientId) filter.clientId = req.query.clientId;
  if (req.query.serviceType) filter.serviceType = req.query.serviceType;
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  const tasks = await ServiceTask.find(filter).sort({ dueDate: 1, createdAt: -1 });
  res.json({ success: true, count: tasks.length, data: tasks });
});

exports.createServiceTask = asyncHandler(async (req, res) => {
  const task = await ServiceTask.create({ ...req.body, ownerId: req.user?._id, firmOwnerId: req.user?.firmOwnerId || req.user?._id });
  res.status(201).json({ success: true, data: task });
});

exports.updateServiceTask = asyncHandler(async (req, res) => {
  const task = await ServiceTask.findOneAndUpdate({ _id: req.params.id, ...ownerFilterFor(req.user) }, req.body, { new: true, runValidators: true });
  if (!task) return res.status(404).json({ success: false, message: 'Service task not found' });
  res.json({ success: true, data: task });
});

exports.deleteServiceTask = asyncHandler(async (req, res) => {
  const task = await ServiceTask.findOneAndDelete({ _id: req.params.id, ...ownerFilterFor(req.user) });
  if (!task) return res.status(404).json({ success: false, message: 'Service task not found' });
  res.json({ success: true, message: 'Service task deleted successfully' });
});
