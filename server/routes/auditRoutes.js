const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const { listAuditLogs } = require('../controllers/auditController');
const router = express.Router();

router.get('/', protect, authorize('Admin', 'Manager'), listAuditLogs);

module.exports = router;
