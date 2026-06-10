const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/paymentGatewayController');
const router = express.Router();

router.get('/transactions', protect, authorize('Admin', 'Manager', 'Accountant', 'CA', 'Consultant'), ctrl.listTransactions);
router.post('/orders/:invoiceId', protect, authorize('Admin', 'Manager', 'Accountant', 'CA'), ctrl.createOrder);
router.post('/verify', protect, authorize('Admin', 'Manager', 'Accountant', 'CA'), ctrl.verify);
router.post('/webhook', ctrl.webhook);

module.exports = router;
