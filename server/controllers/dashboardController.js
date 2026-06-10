const Client = require('../models/Client');
const Lead = require('../models/Lead');
const ITRFiling = require('../models/ITRFiling');
const GSTFiling = require('../models/GSTFiling');
const Invoice = require('../models/Invoice');
const Document = require('../models/Document');
const Reminder = require('../models/Reminder');
const ServiceTask = require('../models/ServiceTask');
const ComplianceCalendar = require('../models/ComplianceCalendar');
const AutomationLog = require('../models/AutomationLog');
const { WhatsAppMessage } = require('../models/WhatsApp');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { ownerFilterFor } = require('../services/usageLimitService');

const toDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const startOfDay = (date = new Date()) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date, days) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const statusOpen = ['pending', 'docs_pending', 'processing', 'review'];
const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const serviceColors = ['#6366F1', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6'];

const formatDue = (value) => {
  const date = toDate(value);
  if (!date) return 'No due date';
  const today = startOfDay();
  const diff = Math.round((startOfDay(date) - today) / 86400000);
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const priorityFromDue = (value, status) => {
  if (status === 'overdue') return 'high';
  const date = toDate(value);
  if (!date) return 'low';
  const diff = Math.round((startOfDay(date) - startOfDay()) / 86400000);
  if (diff <= 1) return 'high';
  if (diff <= 7) return 'medium';
  return 'low';
};

const taskRoute = (type, id) => {
  if (type === 'gst') return `/app/gst/${id}`;
  if (type === 'itr') return `/app/itr/${id}`;
  if (type === 'payment') return '/app/payments';
  if (type === 'service') return '/app/tax-automation';
  return '/app/dashboard';
};

const buildTask = ({ id, title, type, client, dueDate, status }) => ({
  id: String(id),
  title,
  type,
  priority: priorityFromDue(dueDate, status),
  done: ['filed', 'completed', 'paid', 'done'].includes(status),
  client,
  due: formatDue(dueDate),
  route: taskRoute(type, id),
});

const buildMonthlyRevenue = (invoices) => {
  const currentYear = new Date().getFullYear();
  const buckets = monthLabels.map((month) => ({ month, revenue: 0, target: 0, clients: 0 }));
  const uniqueClientsByMonth = Array.from({ length: 12 }, () => new Set());

  invoices.forEach((invoice) => {
    const paid = invoice.status === 'paid' || invoice.paymentStatus === 'paid';
    if (!paid) return;
    const date = toDate(invoice.paidAt || invoice.date || invoice.createdAt);
    if (!date || date.getFullYear() !== currentYear) return;
    const index = date.getMonth();
    buckets[index].revenue += Number(invoice.total || invoice.amount || 0);
    if (invoice.clientId) uniqueClientsByMonth[index].add(String(invoice.clientId));
  });

  buckets.forEach((bucket, index) => {
    bucket.target = Math.max(bucket.revenue, 0);
    bucket.clients = uniqueClientsByMonth[index].size;
  });
  return buckets;
};

const buildWeeklyActivity = ({ filings, serviceTasks, reminders, logs }) => {
  const today = startOfDay();
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return days.map((day, index) => {
    const start = addDays(monday, index);
    const end = addDays(start, 1);
    const sameDay = (dateValue) => {
      const date = toDate(dateValue);
      return date && date >= start && date < end;
    };

    const dayFilings = filings.filter((item) => sameDay(item.updatedAt || item.createdAt)).length;
    const dayCompleted = [
      ...filings.filter((item) => ['filed', 'completed'].includes(item.status)),
      ...serviceTasks.filter((item) => ['completed', 'filed'].includes(item.status)),
      ...reminders.filter((item) => ['done', 'sent'].includes(item.status)),
    ].filter((item) => sameDay(item.updatedAt || item.createdAt)).length;
    const dayTasks = serviceTasks.filter((item) => sameDay(item.createdAt || item.dueDate)).length + logs.filter((item) => sameDay(item.createdAt)).length;

    return { day, tasks: dayTasks, completed: dayCompleted, filings: dayFilings };
  });
};

const buildServiceBreakdown = async () => {
  const rows = await Client.aggregate([
    { $unwind: { path: '$services', preserveNullAndEmptyArrays: false } },
    { $group: { _id: '$services', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) return [];

  return rows.map((row, index) => ({
    name: row._id || 'Other',
    value: Math.round((row.count / total) * 100),
    count: row.count,
    color: serviceColors[index % serviceColors.length],
  }));
};

exports.getDashboardStats = asyncHandler(async (req, res) => {
  const today = startOfDay();
  const weekEnd = addDays(today, 7);

  const [
    activeClients,
    totalClients,
    totalLeads,
    wonLeads,
    pendingITR,
    pendingGST,
    allITR,
    allGST,
    serviceTasks,
    invoices,
    recentDocuments,
    recentMessages,
    reminders,
    calendar,
    automationLogs,
    serviceBreakdown,
  ] = await Promise.all([
    Client.countDocuments({ status: 'active' }),
    Client.countDocuments(),
    Lead.countDocuments(),
    Lead.countDocuments({ status: 'won' }),
    ITRFiling.find({ status: { $in: ['pending', 'docs_pending', 'processing', 'overdue'] } }).sort({ dueDate: 1, createdAt: -1 }).limit(8).lean(),
    GSTFiling.find({ status: { $in: ['pending', 'processing', 'overdue'] } }).sort({ dueDate: 1, createdAt: -1 }).limit(8).lean(),
    ITRFiling.find().lean(),
    GSTFiling.find().lean(),
    ServiceTask.find({ status: { $in: ['pending', 'docs_pending', 'processing', 'review', 'overdue'] } }).sort({ dueDate: 1, createdAt: -1 }).limit(20).lean(),
    Invoice.find().sort({ createdAt: -1 }).lean(),
    Document.find().sort({ createdAt: -1 }).limit(8).lean(),
    WhatsAppMessage.find().sort({ createdAt: -1 }).limit(7).lean(),
    Reminder.find().sort({ dueDate: 1, createdAt: -1 }).limit(20).lean(),
    ComplianceCalendar.find().sort({ dueDate: 1 }).limit(20).lean(),
    AutomationLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    buildServiceBreakdown(),
  ]);

  const paidInvoices = invoices.filter((invoice) => invoice.status === 'paid' || invoice.paymentStatus === 'paid');
  const totalRevenue = paidInvoices.reduce((sum, invoice) => sum + Number(invoice.total || invoice.amount || 0), 0);
  const pendingInvoiceAmount = invoices
    .filter((invoice) => ['pending', 'overdue'].includes(invoice.status))
    .reduce((sum, invoice) => sum + Number(invoice.total || invoice.amount || 0), 0);

  const filings = [...allITR, ...allGST];
  const openFilings = filings.filter((filing) => statusOpen.includes(filing.status) || filing.status === 'overdue');
  const overdueFilings = filings.filter((filing) => filing.status === 'overdue' || (toDate(filing.dueDate) && toDate(filing.dueDate) < today && !['filed', 'completed'].includes(filing.status)));
  const dueThisWeek = filings.filter((filing) => {
    const due = toDate(filing.dueDate);
    return due && due >= today && due <= weekEnd && !['filed', 'completed'].includes(filing.status);
  });

  const tasks = [
    ...pendingGST.map((filing) => buildTask({
      id: filing._id,
      title: `${filing.returnType} ${filing.period} for ${filing.client}`,
      type: 'gst',
      client: filing.client,
      dueDate: filing.dueDate,
      status: filing.status,
    })),
    ...pendingITR.map((filing) => buildTask({
      id: filing._id,
      title: `${filing.itrType} ${filing.ay} for ${filing.client}`,
      type: 'itr',
      client: filing.client,
      dueDate: filing.dueDate,
      status: filing.status,
    })),
    ...serviceTasks.slice(0, 8).map((task) => buildTask({
      id: task._id,
      title: `${task.serviceType}: ${task.taskType}`,
      type: 'service',
      client: task.client,
      dueDate: task.dueDate,
      status: task.status,
    })),
    ...invoices.filter((invoice) => ['pending', 'overdue'].includes(invoice.status)).slice(0, 5).map((invoice) => buildTask({
      id: invoice._id,
      title: `Payment follow-up ${invoice.invoiceNumber || ''}`.trim(),
      type: 'payment',
      client: invoice.client,
      dueDate: invoice.dueDate,
      status: invoice.status,
    })),
  ].sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority])).slice(0, 12);

  const notifications = [
    ...overdueFilings.slice(0, 5).map((filing) => ({
      type: 'deadline',
      title: `${filing.returnType || filing.itrType || 'Tax'} overdue`,
      message: `${filing.client} · due ${formatDue(filing.dueDate)}`,
      read: false,
      priority: 'high',
      time: 'live DB',
    })),
    ...invoices.filter((invoice) => invoice.status === 'overdue').slice(0, 3).map((invoice) => ({
      type: 'payment',
      title: 'Overdue Invoice',
      message: `${invoice.client} · ${invoice.invoiceNumber || 'Invoice'} · ₹${Number(invoice.total || 0).toLocaleString('en-IN')}`,
      read: false,
      priority: 'high',
      time: 'live DB',
    })),
    ...automationLogs.slice(0, 5).map((log) => ({
      type: 'system',
      title: log.action,
      message: log.message,
      read: true,
      priority: log.status === 'failed' ? 'high' : 'medium',
      time: log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN') : 'recently',
    })),
  ].slice(0, 12);

  const gstDueDates = pendingGST
    .filter((filing) => filing.dueDate)
    .reduce((acc, filing) => {
      const key = `${filing.returnType}|${filing.dueDate}`;
      if (!acc[key]) {
        acc[key] = {
          date: new Date(filing.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
          label: `${filing.returnType} (${filing.frequency || 'Monthly'})`,
          clients: 0,
          dueDate: filing.dueDate,
        };
      }
      acc[key].clients += 1;
      return acc;
    }, {});

  const stats = {
    totalRevenue,
    pendingInvoiceAmount,
    revenueGrowth: 0,
    activeClients,
    totalClients,
    clientGrowth: 0,
    pendingFilings: openFilings.length,
    filingsDue: overdueFilings.length,
    dueThisWeek: dueThisWeek.length,
    totalLeads,
    leadConversion: totalLeads ? Math.round((wonLeads / totalLeads) * 100) : 0,
    serviceTasksOpen: serviceTasks.length,
    complianceItems: calendar.length,
  };

  res.json({
    success: true,
    data: {
      stats,
      tasks,
      pendingITR,
      pendingGST,
      recentDocuments,
      recentMessages,
      reminders,
      complianceCalendar: calendar,
      gstDueDates: Object.values(gstDueDates).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)),
      notifications,
      monthlyRevenue: buildMonthlyRevenue(invoices),
      serviceBreakdown,
      weeklyActivity: buildWeeklyActivity({ filings, serviceTasks, reminders, logs: automationLogs }),
    },
  });
});


exports.searchDashboard = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ success: true, data: { query: '', results: [] } });

  const rx = { $regex: q, $options: 'i' };
  const owner = ownerFilterFor(req.user);
  const [clients, leads, itr, gst, documents] = await Promise.all([
    Client.find({ ...owner, $or: [{ name: rx }, { email: rx }, { phone: rx }, { panNumber: rx }, { aadhaarNumber: rx }, { gstNumber: rx }, { company: rx }] }).select('name phone email status lifecycleStage createdAt').limit(5).lean(),
    Lead.find({ $or: [{ name: rx }, { email: rx }, { phone: rx }, { company: rx }, { service: rx }] }).select('name phone email status service createdAt').limit(5).lean(),
    ITRFiling.find({ $or: [{ client: rx }, { itrType: rx }, { ay: rx }, { status: rx }] }).select('client itrType ay status dueDate createdAt').limit(5).lean(),
    GSTFiling.find({ $or: [{ client: rx }, { gstNumber: rx }, { returnType: rx }, { period: rx }, { status: rx }] }).select('client gstNumber returnType period status dueDate createdAt').limit(5).lean(),
    Document.find({ ...owner, $or: [{ name: rx }, { client: rx }, { type: rx }, { originalName: rx }, { ocrText: rx }] }).select('name client type status url createdAt').limit(5).lean(),
  ]);

  const map = (items, type, route, titleFn, subtitleFn) => items.map((item) => ({
    id: item._id,
    type,
    title: titleFn(item),
    subtitle: subtitleFn(item),
    route: typeof route === 'function' ? route(item) : route,
    createdAt: item.createdAt,
  }));

  const results = [
    ...map(clients, 'Client', '/app/clients', (i) => i.name, (i) => `${i.status || 'active'} · ${i.phone || i.email || 'client'}`),
    ...map(leads, 'Lead', '/app/lead-clients', (i) => i.name, (i) => `${i.status || 'new'} · ${i.service || i.phone || 'lead'}`),
    ...map(itr, 'ITR', (i) => `/app/itr/${i._id}`, (i) => `${i.client} · ${i.itrType || 'ITR'}`, (i) => `${i.ay || ''} · ${i.status || 'pending'}`),
    ...map(gst, 'GST', (i) => `/app/gst/${i._id}`, (i) => `${i.client} · ${i.returnType || 'GST'}`, (i) => `${i.period || ''} · ${i.status || 'pending'}`),
    ...map(documents, 'Document', '/app/documents', (i) => i.name, (i) => `${i.client || 'Unassigned'} · ${i.type || 'Other'}`),
  ].slice(0, 20);

  res.json({ success: true, data: { query: q, results } });
});
