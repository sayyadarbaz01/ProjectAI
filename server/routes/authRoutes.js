const express = require('express');
const router  = express.Router();
const { signup, login, getMe, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Public routes
router.post('/signup',   signup);   // POST /api/auth/signup
router.post('/register', signup);   // POST /api/auth/register  (alias — keeps backward compat)
router.post('/login',    login);    // POST /api/auth/login

// Protected routes
router.get ('/me',      protect, getMe);
router.put ('/profile', protect, updateProfile);

module.exports = router;
