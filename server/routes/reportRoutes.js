const express = require('express');
const router = express.Router();
const controller = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.get('/', controller.getReports);
module.exports = router;
