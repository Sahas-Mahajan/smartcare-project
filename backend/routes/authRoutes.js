const express = require('express');
const router = express.Router();
const {
  sendRegistrationOtp,
  verifyOtpAndRegister,
  resendRegistrationOtp,
  registerUser,
  loginUser,
  getMe,
  updateUserProfile,
  deleteUserProfile,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

/**
 * Public Authentication Routes (Caregiver)
 */
router.post('/send-otp', sendRegistrationOtp);
router.post('/verify-register', verifyOtpAndRegister);
router.post('/resend-otp', resendRegistrationOtp);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

/**
 * Private Authenticated Routes
 */
router.get('/me', protect, getMe);
router.get('/profile', protect, getMe);
router.put('/profile', protect, updateUserProfile);
router.delete('/profile', protect, deleteUserProfile);

module.exports = router;
