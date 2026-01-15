const express = require('express');
const router = express.Router();
const { signup, verifyOTP, login, resendOTP } = require('../controllers/authController');
const { validateSignup, validateLogin, validateOTP, validateResendOTP } = require('../middleware/validateInput');
const authenticateToken = require('../middleware/authMiddleware');

// Public routes
router.post('/signup', validateSignup, signup);
router.post('/verify-otp', validateOTP, verifyOTP);
router.post('/login', validateLogin, login);
router.post('/resend-otp', validateResendOTP, resendOTP);

// Protected route - Get user profile
router.get('/profile', authenticateToken, (req, res) => {
  res.json({ 
    message: 'Profile data',
    user: req.user 
  });
});

module.exports = router;