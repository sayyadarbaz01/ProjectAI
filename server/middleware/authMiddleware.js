const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ─── protect — verify JWT and attach req.user ──────────────────────────────────
exports.protect = async (req, res, next) => {
  let token;

  // Accept token from Authorization header: "Bearer <token>"
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized. Please login.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'taxflow_secret_key');
    const user    = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists.' });
    }
    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Account deactivated. Contact support.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please login again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token. Please login again.' });
  }
};

// ─── adminOnly — allow only Admin role ────────────────────────────────────────
exports.adminOnly = (req, res, next) => {
  if (!req.user || !['SuperAdmin', 'Admin'].includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Admin access required.' });
  }
  next();
};

// ─── authorize — allow specific roles ─────────────────────────────────────────
exports.authorize = (...roles) => (req, res, next) => {
  if (req.user?.role === 'SuperAdmin' || req.user?.isSuperAdmin) return next();
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Requires one of: ${roles.join(', ')}`,
    });
  }
  next();
};
