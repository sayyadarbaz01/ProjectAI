const User = require('../models/User');
const Client = require('../models/Client');
const Invoice = require('../models/Invoice');
const Document = require('../models/Document');
const ServiceTask = require('../models/ServiceTask');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { writeAuditLog } = require('../services/auditService');
const { PLAN_LIMITS, getPlanLimits, getUsageForUser } = require('../services/usageLimitService');

exports.getAdminStats = asyncHandler(async (req, res) => {
  const [totalUsers, activeUsers, totalClients, documents, tasks, invoices] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: 'active' }),
    Client.countDocuments(),
    Document.find().select('sizeBytes').lean(),
    ServiceTask.find().select('status').lean(),
    Invoice.find({ status: 'paid' }),
  ]);

  const totalRevenue = invoices.reduce((s, i) => s + (i.total || 0), 0);
  const storageMB = Math.round((documents.reduce((sum, doc) => sum + Number(doc.sizeBytes || 0), 0) / (1024 * 1024)) * 100) / 100;
  const activeSubscriptions = await User.countDocuments({ subscriptionStatus: { $in: ['trial', 'active'] }, status: 'active' });

  res.json({
    success: true,
    data: {
      totalUsers,
      activeUsers,
      totalClients,
      totalDocuments: documents.length,
      storageMB,
      totalRevenue,
      activeSubscriptions,
      pendingTasks: tasks.filter((t) => ['pending', 'docs_pending', 'processing', 'review', 'overdue'].includes(t.status)).length,
      completedTasks: tasks.filter((t) => ['completed', 'filed'].includes(t.status)).length,
      plans: PLAN_LIMITS,
      currentUserUsage: await getUsageForUser(req.user),
      currentUserLimits: getPlanLimits(req.user.plan),
      costMode: '10-client MVP: free tiers + strict usage limits enabled',
    },
  });
});

exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  const enriched = await Promise.all(users.map(async (user) => {
    const usage = await getUsageForUser(user);
    return { ...user.toObject(), usage, limits: getPlanLimits(user.plan) };
  }));
  res.json({ success: true, count: enriched.length, data: enriched });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const allowed = ['status', 'plan', 'subscriptionStatus', 'subscriptionStart', 'subscriptionEnd', 'usageLimitsOverride', 'role', 'isSuperAdmin', 'company', 'phone', 'name'];
  const payload = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
  const user = await User.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  await writeAuditLog({ req, action: 'USER_UPDATED', resource: 'User', resourceId: user._id, after: user });
  res.json({ success: true, data: user });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  await writeAuditLog({ req, action: 'USER_DELETED', resource: 'User', resourceId: user._id, before: user });
  res.json({ success: true, message: 'User deleted' });
});
