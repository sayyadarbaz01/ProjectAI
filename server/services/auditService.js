const AuditLog = require('../models/AuditLog');

const writeAuditLog = async ({ req, action, resource, resourceId, before, after, status = 'success', meta = {} }) => {
  try {
    return await AuditLog.create({
      userId: req?.user?._id,
      userName: req?.user?.name,
      role: req?.user?.role,
      action,
      resource,
      resourceId: resourceId ? String(resourceId) : undefined,
      method: req?.method,
      path: req?.originalUrl,
      ip: req?.ip,
      status,
      before,
      after,
      meta,
    });
  } catch (err) {
    // Audit logging must never break business flow.
    return null;
  }
};

module.exports = { writeAuditLog };
