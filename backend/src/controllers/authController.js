// ============================================
// CertiTrack - Auth Controller
// ============================================
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const {
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../services/tokenService');
const { logActivity } = require('../services/activityService');
const { sendEmail, buildOtpEmail } = require('../services/emailService');

const otpExpiresInMinutes = Number(process.env.AUTH_OTP_EXPIRY_MINUTES || 10);

const createOtp = () => String(crypto.randomInt(100000, 1000000));
const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

const issueLoginChallenge = (user) =>
  jwt.sign(
    { id: user._id.toString(), purpose: 'login_otp' },
    process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );

/**
 * @desc    Register a new student
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, usn, department, section, semester, phone } =
    req.body;

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'User already exists with this email');
  }

  // Create student user
  const user = await User.create({
    name,
    email,
    password,
    role: 'student', // Only students can self-register
    usn,
    department,
    section,
    semester,
    phone,
  });

  const otp = createOtp();
  user.emailVerificationOtpHash = hashOtp(otp);
  user.emailVerificationOtpExpiresAt = new Date(Date.now() + otpExpiresInMinutes * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const verificationEmail = buildOtpEmail({
    title: 'Verify Your Email',
    intro: 'Use this code to verify your CertiTrack student account.',
    otp,
    expiryMinutes: otpExpiresInMinutes,
    actionLabel: 'email verification',
  });

  await sendEmail({
    to: user.email,
    subject: 'Verify your CertiTrack email',
    ...verificationEmail,
  });

  // Log activity
  await logActivity({
    userId: user._id,
    action: 'REGISTER',
    description: `New student registered: ${user.name}`,
    targetModel: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  // Respond
  const userResponse = await User.findById(user._id).populate(
    'department section'
  );

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify your email before logging in.',
    data: {
      user: userResponse,
      requiresEmailVerification: true,
    },
  });
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user with password
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account has been deactivated. Contact admin.');
  }

  // Check password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.role === 'student' && !user.emailVerified) {
    throw new ApiError(403, 'Email not verified. Please verify your email first.');
  }

  if (user.role !== 'student') {
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    setAuthCookies(res, accessToken, refreshToken);

    await logActivity({
      userId: user._id,
      action: 'LOGIN',
      description: `User logged in: ${user.name}`,
      targetModel: 'User',
      targetId: user._id,
      ipAddress: req.ip,
    });

    const userResponse = await User.findById(user._id).populate('department section');
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        accessToken,
        requiresOtp: false,
      },
    });
    return;
  }

  const otp = createOtp();
  user.loginOtpHash = hashOtp(otp);
  user.loginOtpExpiresAt = new Date(Date.now() + otpExpiresInMinutes * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const loginOtpEmail = buildOtpEmail({
    title: 'Login Verification',
    intro: 'Use this one-time code to complete your CertiTrack login.',
    otp,
    expiryMinutes: otpExpiresInMinutes,
    actionLabel: 'login',
  });

  await sendEmail({
    to: user.email,
    subject: 'Your CertiTrack login OTP',
    ...loginOtpEmail,
  });

  const challengeToken = issueLoginChallenge(user);

  // Log activity
  await logActivity({
    userId: user._id,
    action: 'LOGIN_OTP_SENT',
    description: `Login OTP sent to: ${user.name}`,
    targetModel: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  const userResponse = await User.findById(user._id).populate(
    'department section'
  );

  res.status(200).json({
    success: true,
    message: 'OTP sent to your email',
    data: {
      user: userResponse,
      challengeToken,
      requiresOtp: true,
    },
  });
});

const verifyLoginOtp = asyncHandler(async (req, res) => {
  const { challengeToken, otp } = req.body;
  if (!challengeToken || !otp) {
    throw new ApiError(400, 'Challenge token and OTP are required');
  }

  const decoded = jwt.verify(
    challengeToken,
    process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET
  );
  if (decoded.purpose !== 'login_otp') {
    throw new ApiError(401, 'Invalid login challenge');
  }

  const user = await User.findById(decoded.id).select('+loginOtpHash');
  if (!user) throw new ApiError(401, 'Invalid login challenge');

  if (!user.loginOtpHash || !user.loginOtpExpiresAt || user.loginOtpExpiresAt < new Date()) {
    throw new ApiError(401, 'OTP expired. Please login again.');
  }

  if (hashOtp(otp) !== user.loginOtpHash) {
    throw new ApiError(401, 'Invalid OTP');
  }

  user.loginOtpHash = undefined;
  user.loginOtpExpiresAt = undefined;
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });
  setAuthCookies(res, accessToken, refreshToken);

  await logActivity({
    userId: user._id,
    action: 'LOGIN',
    description: `User logged in: ${user.name}`,
    targetModel: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  const userResponse = await User.findById(user._id).populate('department section');
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: userResponse,
      accessToken,
    },
  });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const user = await User.findOne({ email }).select('+emailVerificationOtpHash');
  if (!user) throw new ApiError(404, 'User not found');

  if (!user.emailVerificationOtpHash || !user.emailVerificationOtpExpiresAt || user.emailVerificationOtpExpiresAt < new Date()) {
    throw new ApiError(401, 'Verification code expired. Please request a new code.');
  }

  if (hashOtp(otp) !== user.emailVerificationOtpHash) {
    throw new ApiError(401, 'Invalid verification code');
  }

  user.emailVerified = true;
  user.emailVerificationOtpHash = undefined;
  user.emailVerificationOtpExpiresAt = undefined;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({ success: true, message: 'Email verified successfully' });
});

const resendEmailVerification = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, 'User not found');
  if (user.emailVerified) throw new ApiError(400, 'Email already verified');

  const otp = createOtp();
  user.emailVerificationOtpHash = hashOtp(otp);
  user.emailVerificationOtpExpiresAt = new Date(Date.now() + otpExpiresInMinutes * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const verificationEmail = buildOtpEmail({
    title: 'Verify Your Email',
    intro: 'Use this code to verify your CertiTrack student account.',
    otp,
    expiryMinutes: otpExpiresInMinutes,
    actionLabel: 'email verification',
  });

  await sendEmail({
    to: user.email,
    subject: 'Verify your CertiTrack email',
    ...verificationEmail,
  });

  res.status(200).json({ success: true, message: 'Verification code sent' });
});

/**
 * @desc    Refresh access token
 * @route   POST /api/auth/refresh
 * @access  Public
 */
const refreshAccessToken = asyncHandler(async (req, res) => {
  const token =
    req.cookies?.refreshToken || req.body?.refreshToken;

  if (!token) {
    throw new ApiError(401, 'No refresh token provided');
  }

  // Verify refresh token
  const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

  // Find user and validate stored refresh token
  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== token) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  // Generate new tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Update stored refresh token
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Set new cookies
  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    data: { accessToken },
  });
});

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = asyncHandler(async (req, res) => {
  // Clear refresh token from DB
  await User.findByIdAndUpdate(req.user._id, { refreshToken: '' });

  // Log activity
  await logActivity({
    userId: req.user._id,
    action: 'LOGOUT',
    description: `User logged out: ${req.user.name}`,
    targetModel: 'User',
    targetId: req.user._id,
    ipAddress: req.ip,
  });

  // Clear cookies
  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('department section');

  res.status(200).json({
    success: true,
    data: { user },
  });
});

/**
 * @desc    Update profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const allowedUpdates = ['name', 'phone', 'semester', 'usn', 'section'];
  const updates = {};

  allowedUpdates.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  }).populate('department section');

  await logActivity({
    userId: req.user._id,
    action: 'PROFILE_UPDATE',
    description: `Profile updated by: ${user.name}`,
    targetModel: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user },
  });
});

/**
 * @desc    Change password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
  });
});

module.exports = {
  register,
  login,
  verifyLoginOtp,
  verifyEmail,
  resendEmailVerification,
  refreshAccessToken,
  logout,
  getMe,
  updateProfile,
  changePassword,
};
