// ============================================
// CertiTrack - Department Controller
// ============================================
const Department = require('../models/Department');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

const getDepartments = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.active === 'true') query.isActive = true;
  const departments = await Department.find(query).sort('name');
  res.json({ success: true, data: { departments } });
});

const getDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');
  res.json({ success: true, data: { department: dept } });
});

const createDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.create(req.body);
  res.status(201).json({ success: true, message: 'Department created', data: { department: dept } });
});

const updateDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!dept) throw new ApiError(404, 'Department not found');
  res.json({ success: true, message: 'Department updated', data: { department: dept } });
});

const deleteDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findByIdAndDelete(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');
  res.json({ success: true, message: 'Department deleted' });
});

module.exports = { getDepartments, getDepartment, createDepartment, updateDepartment, deleteDepartment };
