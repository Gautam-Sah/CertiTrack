// ============================================
// CertiTrack - User Management Controller
// ============================================
const User = require('../models/User');
const Certificate = require('../models/Certificate');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const { logActivity } = require('../services/activityService');
const { deleteFromS3 } = require('../services/s3Service');

// @desc Get all users | @route GET /api/users | @access Admin
const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, role, department, search, isActive, sort = '-createdAt' } = req.query;
  const query = {};
  if (role) query.role = role;
  if (department) query.department = department;
  if (isActive !== undefined) query.isActive = isActive === 'true';
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { usn: { $regex: search, $options: 'i' } },
    ];
  }
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const users = await User.find(query).populate('department', 'name code').populate('section', 'name')
    .sort(sort).skip((pageNum - 1) * limitNum).limit(limitNum);
  const total = await User.countDocuments(query);
  res.json({ success: true, data: { users, pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) } } });
});

// @desc Get single user | @route GET /api/users/:id | @access Admin
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).populate('department section');
  if (!user) throw new ApiError(404, 'User not found');
  const certificateCount = await Certificate.countDocuments({ uploadedBy: user._id });
  res.json({ success: true, data: { user, certificateCount } });
});

// @desc Create user | @route POST /api/users | @access Admin
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, section, usn, semester, phone } = req.body;
  if (await User.findOne({ email })) throw new ApiError(400, 'Email already in use');
  const user = await User.create({ name, email, password, role, department, section, usn, semester, phone });
  await logActivity({ userId: req.user._id, action: 'USER_CREATE', description: `Created ${role}: ${name}`, targetModel: 'User', targetId: user._id, ipAddress: req.ip });
  const populated = await User.findById(user._id).populate('department section');
  res.status(201).json({ success: true, message: 'User created', data: { user: populated } });
});

// @desc Update user | @route PUT /api/users/:id | @access Admin
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin' && req.body.role !== 'admin') {
    const count = await User.countDocuments({ role: 'admin' });
    if (count <= 1) throw new ApiError(400, 'Cannot remove last admin');
  }
  const updated = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate('department section');
  await logActivity({ userId: req.user._id, action: 'USER_UPDATE', description: `Updated: ${updated.name}`, targetModel: 'User', targetId: updated._id, ipAddress: req.ip });
  res.json({ success: true, message: 'User updated', data: { user: updated } });
});

// @desc Delete user | @route DELETE /api/users/:id | @access Admin
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user._id.toString() === req.user._id.toString()) throw new ApiError(400, 'Cannot delete yourself');
  if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) throw new ApiError(400, 'Cannot delete last admin');
  const certs = await Certificate.find({ uploadedBy: user._id });
  for (const c of certs) { await deleteFromS3(c.fileKey); if (c.previewImageKey) await deleteFromS3(c.previewImageKey); }
  await Certificate.deleteMany({ uploadedBy: user._id });
  await User.findByIdAndDelete(req.params.id);
  await logActivity({ userId: req.user._id, action: 'USER_DELETE', description: `Deleted: ${user.name}`, targetModel: 'User', targetId: user._id, ipAddress: req.ip });
  res.json({ success: true, message: 'User deleted' });
});

// @desc Reset password | @route PUT /api/users/:id/reset-password | @access Admin
const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  user.password = req.body.newPassword;
  await user.save();
  await logActivity({ userId: req.user._id, action: 'PASSWORD_RESET', description: `Password reset for: ${user.name}`, targetModel: 'User', targetId: user._id, ipAddress: req.ip });
  res.json({ success: true, message: 'Password reset successfully' });
});

module.exports = { getUsers, getUser, createUser, updateUser, deleteUser, resetPassword };
