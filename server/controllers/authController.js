const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorMiddleware');

// ─── Helper ────────────────────────────────────────────────────────────────────
const generateToken = (id) =>
  jwt.sign(
    { id },
    process.env.JWT_SECRET || 'taxflow_secret_key',
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );

const normalizeEmail = (email = '') => String(email || '').toLowerCase().trim();
const superAdminEmails = () => String(process.env.SUPER_ADMIN_EMAILS || process.env.SUPER_ADMIN_EMAIL || '')
  .split(',')
  .map(normalizeEmail)
  .filter(Boolean);
const isConfiguredSuperAdmin = (email) => superAdminEmails().includes(normalizeEmail(email));

const userPayload = (user, token) => ({
  user: {
    id:     user._id,
    name:   user.name,
    email:  user.email,
    phone:  user.phone  || '',
    company:user.company|| '',
    role:   user.role,
    isSuperAdmin: Boolean(user.isSuperAdmin || user.role === 'SuperAdmin'),
    avatar: user.avatar || '',
    status: user.status,
    plan:   user.plan,
    subscriptionStatus: user.subscriptionStatus,
  },
  token,
});

// ─── POST /api/auth/signup ─────────────────────────────────────────────────────
exports.signup = asyncHandler(async (req, res) => {
  const { name, email, password, phone, company, role } = req.body;

  if (!name || !name.trim())
    return res.status(400).json({ success: false, message: 'Full name is required' });
  if (!email || !email.trim())
    return res.status(400).json({ success: false, message: 'Email is required' });
  if (!password || password.length < 6)
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing)
    return res.status(400).json({ success: false, message: 'This email is already registered. Please login instead.' });

  const userCount = await User.countDocuments();
  const signupEmail = normalizeEmail(email);
  const firstUser = userCount === 0;
  const configuredSuperAdmin = isConfiguredSuperAdmin(signupEmail);
  const allowedRoles = ['Admin', 'Manager', 'Accountant', 'CA', 'Consultant', 'Staff'];
  const safeRole = (firstUser || configuredSuperAdmin) ? 'SuperAdmin' : (allowedRoles.includes(role) ? role : 'CA');

  const user = await User.create({
    name:    name.trim(),
    email:   signupEmail,
    password,
    phone:   phone   || '',
    company: company || '',
    role:    safeRole,
    isSuperAdmin: safeRole === 'SuperAdmin',
    plan:    (firstUser || configuredSuperAdmin) ? 'Enterprise' : 'FounderMVP',
    subscriptionStatus: 'trial',
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully! Please login.',
    data: userPayload(user, token),
  });
});

// ─── POST /api/auth/login ──────────────────────────────────────────────────────
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !email.trim())
    return res.status(400).json({ success: false, message: 'Email is required' });
  if (!password)
    return res.status(400).json({ success: false, message: 'Password is required' });

  // Find user — include password field (select:false by default)
  const user = await User.findOne({ email: normalizeEmail(email) }).select('+password');

  // User not found → "Please sign up first"
  if (!user)
    return res.status(401).json({ success: false, message: 'No account found with this email. Please sign up first.' });

  // Wrong password
  const isMatch = await user.matchPassword(password);
  if (!isMatch)
    return res.status(401).json({ success: false, message: 'Incorrect password. Please try again.' });

  if (isConfiguredSuperAdmin(user.email) && (!user.isSuperAdmin || user.role !== 'SuperAdmin')) {
    user.isSuperAdmin = true;
    user.role = 'SuperAdmin';
    user.plan = 'Enterprise';
    await user.save({ validateBeforeSave: false });
  }

  // Account inactive
  if (user.status === 'inactive')
    return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact support.' });

  const token = generateToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Login successful!',
    data: userPayload(user, token),
  });
});

// ─── GET /api/auth/me ──────────────────────────────────────────────────────────
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user)
    return res.status(404).json({ success: false, message: 'User not found' });
  res.status(200).json({ success: true, data: user });
});

// ─── PUT /api/auth/profile ─────────────────────────────────────────────────────
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, company, role } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { name, phone, company, role },
    { new: true, runValidators: true }
  );
  res.status(200).json({ success: true, data: user });
});
