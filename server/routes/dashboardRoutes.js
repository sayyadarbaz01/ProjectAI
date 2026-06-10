const express = require('express');
const router = express.Router();
const { getDashboardStats, searchDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

router.get('/stats', protect, getDashboardStats);
router.get('/search', protect, searchDashboard);

module.exports = router;
