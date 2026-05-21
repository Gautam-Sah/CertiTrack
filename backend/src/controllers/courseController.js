// ============================================
// CertiTrack - Course Controller
// ============================================
const Course = require('../models/Course');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

const getCourses = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.department) query.department = req.query.department;
  if (req.query.active === 'true') query.isActive = true;
  const courses = await Course.find(query).populate('department', 'name code').sort('name');
  res.json({ success: true, data: { courses } });
});

const getCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).populate('department', 'name code');
  if (!course) throw new ApiError(404, 'Course not found');
  res.json({ success: true, data: { course } });
});

const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create(req.body);
  const populated = await Course.findById(course._id).populate('department', 'name code');
  res.status(201).json({ success: true, message: 'Course created', data: { course: populated } });
});

const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate('department', 'name code');
  if (!course) throw new ApiError(404, 'Course not found');
  res.json({ success: true, message: 'Course updated', data: { course } });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');
  res.json({ success: true, message: 'Course deleted' });
});

module.exports = { getCourses, getCourse, createCourse, updateCourse, deleteCourse };
