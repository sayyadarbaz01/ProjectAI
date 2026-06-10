const Reminder = require('../models/Reminder');
const { asyncHandler } = require('../middleware/errorMiddleware');

exports.getReminders = asyncHandler(async (req, res) => {
  const { status, type } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (type && type !== 'all') filter.type = type;
  const reminders = await Reminder.find(filter).sort({ dueDate: 1 });
  res.json({ success: true, count: reminders.length, data: reminders });
});

exports.createReminder = asyncHandler(async (req, res) => {
  const reminder = await Reminder.create(req.body);
  res.status(201).json({ success: true, data: reminder });
});

exports.updateReminder = asyncHandler(async (req, res) => {
  const reminder = await Reminder.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!reminder) return res.status(404).json({ success: false, message: 'Reminder not found' });
  res.json({ success: true, data: reminder });
});

exports.deleteReminder = asyncHandler(async (req, res) => {
  const reminder = await Reminder.findByIdAndDelete(req.params.id);
  if (!reminder) return res.status(404).json({ success: false, message: 'Reminder not found' });
  res.json({ success: true, message: 'Reminder deleted' });
});
