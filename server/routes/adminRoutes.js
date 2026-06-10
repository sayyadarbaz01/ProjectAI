const express = require('express');
const router = express.Router();
const { getAdminStats, getUsers, updateUser, deleteUser } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('SuperAdmin', 'Admin', 'Manager'));
router.get('/stats', getAdminStats);
router.route('/users').get(getUsers);
router.route('/users/:id').put(updateUser).delete(deleteUser);

module.exports = router;
