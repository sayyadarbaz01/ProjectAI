const express = require('express');
const cors    = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { errorHandler } = require('./middleware/errorMiddleware');

// ── Route imports ──────────────────────────────────────────────────────────────
const authRoutes      = require('./routes/authRoutes');
const clientRoutes    = require('./routes/clientRoutes');
const leadRoutes      = require('./routes/leadRoutes');
const itrRoutes       = require('./routes/itrRoutes');
const gstRoutes       = require('./routes/gstRoutes');
const documentRoutes  = require('./routes/documentRoutes');
const invoiceRoutes   = require('./routes/invoiceRoutes');
const reminderRoutes  = require('./routes/reminderRoutes');
const whatsappRoutes  = require('./routes/whatsappRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes     = require('./routes/adminRoutes');
const automationRoutes = require('./routes/automationRoutes');
const aiRoutes         = require('./routes/aiRoutes');
const reportRoutes     = require('./routes/reportRoutes');
const paymentGatewayRoutes = require('./routes/paymentGatewayRoutes');
const taxComputationRoutes = require('./routes/taxComputationRoutes');
const serviceTaskRoutes = require('./routes/serviceTaskRoutes');
const auditRoutes = require('./routes/auditRoutes');

const app = express();

// ── Global Middleware ──────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  limit: Number(process.env.RATE_LIMIT_MAX || 500),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
}));
app.use(express.json({ limit: process.env.JSON_LIMIT || '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// ── Health check ───────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) =>
  res.json({ success: true, message: '🚀 TaxFlow API is running', timestamp: new Date().toISOString() })
);

// ── API Routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/clients',   clientRoutes);
app.use('/api/leads',     leadRoutes);
app.use('/api/itr',       itrRoutes);
app.use('/api/gst',       gstRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/invoices',  invoiceRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/whatsapp',  whatsappRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin',     adminRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/ai',        aiRoutes);
app.use('/api/reports',   reportRoutes);
app.use('/api/payments',  paymentGatewayRoutes);
app.use('/api/tax-computations', taxComputationRoutes);
app.use('/api/service-tasks', serviceTaskRoutes);
app.use('/api/audit', auditRoutes);

// ── 404 handler ────────────────────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` })
);

// ── Centralised error handler (must be last) ───────────────────────────────────
app.use(errorHandler);

module.exports = app;
