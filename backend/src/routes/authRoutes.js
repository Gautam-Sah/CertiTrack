// ============================================
// CertiTrack - Auth Routes
// ============================================
const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  register, login, verifyLoginOtp, verifyEmail, resendEmailVerification,
  refreshAccessToken, logout, getMe, updateProfile, changePassword,
} = require('../controllers/authController');

router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('usn').trim().notEmpty().withMessage('USN is required'),
  body('department').notEmpty().withMessage('Department is required'),
], validate, register);

router.post('/login', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
], validate, login);

router.post('/login/verify-otp', [
  body('challengeToken').notEmpty().withMessage('Challenge token is required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('Valid OTP is required'),
], validate, verifyLoginOtp);

router.post('/verify-email', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('Valid OTP is required'),
], validate, verifyEmail);

router.post('/resend-email-verification', [
  body('email').isEmail().withMessage('Valid email is required'),
], validate, resendEmailVerification);

router.post('/refresh', refreshAccessToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
], validate, changePassword);

module.exports = router;
