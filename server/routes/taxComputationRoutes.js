const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/taxComputationController');
const router = express.Router();

router.get('/', protect, ctrl.list);
router.post('/calculate', protect, ctrl.calculate);
router.post('/', protect, authorize('Admin', 'Manager', 'Accountant', 'CA'), ctrl.save);

module.exports = router;
