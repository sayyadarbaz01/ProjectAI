const GSTFiling = require('../models/GSTFiling');
const ITRFiling = require('../models/ITRFiling');
const Invoice = require('../models/Invoice');
const AutomationLog = require('../models/AutomationLog');
const ComplianceCalendar = require('../models/ComplianceCalendar');

const ok = (res, data) => res.json({ success: true, data });

exports.getReports = async (req, res, next) => {
  try {
    const [gst, itr, invoices, logs, calendar] = await Promise.all([
      GSTFiling.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, taxAmount: { $sum: '$taxAmount' } } }]),
      ITRFiling.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, taxPayable: { $sum: '$taxPayable' } } }]),
      Invoice.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$total' } } }]),
      AutomationLog.find().sort({ createdAt: -1 }).limit(25).lean(),
      ComplianceCalendar.find().sort({ dueDate: 1 }).limit(80).lean(),
    ]);
    ok(res, { gst, itr, invoices, logs, calendar });
  } catch (e) { next(e); }
};
