// ============================================
// CertiTrack - Dashboard Controller
// ============================================
const User = require('../models/User');
const Certificate = require('../models/Certificate');
const Department = require('../models/Department');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc Get dashboard stats | @route GET /api/dashboard/stats
const getDashboardStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalStudents, totalFaculty, totalCertificates, pendingCerts, approvedCerts, rejectedCerts] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'faculty' }),
    Certificate.countDocuments(),
    Certificate.countDocuments({ status: 'pending' }),
    Certificate.countDocuments({ status: 'approved' }),
    Certificate.countDocuments({ status: 'rejected' }),
  ]);

  // Department-wise certificate counts
  const deptStats = await Certificate.aggregate([
    { $group: { _id: '$department', count: { $sum: 1 } } },
    { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
    { $unwind: '$dept' },
    { $project: { name: '$dept.name', code: '$dept.code', count: 1 } },
    { $sort: { count: -1 } },
  ]);

  // Certificate type distribution
  const typeStats = await Certificate.aggregate([
    { $group: { _id: '$certificateType', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  // Recent uploads
  const recentUploads = await Certificate.find()
    .populate('uploadedBy', 'name email').populate('department', 'name')
    .sort('-createdAt').limit(10);

  // Top active students
  const topStudents = await Certificate.aggregate([
    { $group: { _id: '$uploadedBy', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 5 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'student' } },
    { $unwind: '$student' },
    { $project: { name: '$student.name', email: '$student.email', count: 1 } },
  ]);

  // Monthly upload trends (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const monthlyTrends = await Certificate.aggregate([
    { $match: { createdAt: { $gte: sixMonthsAgo } } },
    { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  res.json({
    success: true,
    data: {
      overview: { totalUsers, totalStudents, totalFaculty, totalCertificates, pendingCerts, approvedCerts, rejectedCerts },
      deptStats, typeStats, recentUploads, topStudents, monthlyTrends,
    },
  });
});

// @desc Get student-specific stats | @route GET /api/dashboard/student-stats
const getStudentStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [total, pending, approved, rejected] = await Promise.all([
    Certificate.countDocuments({ uploadedBy: userId }),
    Certificate.countDocuments({ uploadedBy: userId, status: 'pending' }),
    Certificate.countDocuments({ uploadedBy: userId, status: 'approved' }),
    Certificate.countDocuments({ uploadedBy: userId, status: 'rejected' }),
  ]);
  const typeBreakdown = await Certificate.aggregate([
    { $match: { uploadedBy: userId } },
    { $group: { _id: '$certificateType', count: { $sum: 1 } } },
  ]);
  const recent = await Certificate.find({ uploadedBy: userId })
    .populate('department', 'name').sort('-createdAt').limit(5);
  res.json({ success: true, data: { total, pending, approved, rejected, typeBreakdown, recent } });
});

module.exports = { getDashboardStats, getStudentStats };
