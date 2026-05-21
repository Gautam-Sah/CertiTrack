// ============================================
// CertiTrack - Auth Controller
// ============================================
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const {
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../services/tokenService');
const { logActivity } = require('../services/activityService');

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

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Set cookies
  setAuthCookies(res, accessToken, refreshToken);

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
    message: 'Registration successful',
    data: {
      user: userResponse,
      accessToken,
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

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Set cookies
  setAuthCookies(res, accessToken, refreshToken);

  // Log activity
  await logActivity({
    userId: user._id,
    action: 'LOGIN',
    description: `User logged in: ${user.name}`,
    targetModel: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  // Respond
  const userResponse = await User.findById(user._id).populate(
    'department section'
  );

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: userResponse,
      accessToken,
    },
  });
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
  refreshAccessToken,
  logout,
  getMe,
  updateProfile,
  changePassword,
};
