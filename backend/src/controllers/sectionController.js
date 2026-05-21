// ============================================
// CertiTrack - Section Controller
// ============================================
const Section = require('../models/Section');
const User = require('../models/User');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

const getSections = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.department) query.department = req.query.department;
  if (req.query.active === 'true') query.isActive = true;
  const sections = await Section.find(query).populate('department', 'name code').sort('name');
  res.json({ success: true, data: { sections } });
});

const getSection = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.id).populate('department');
  if (!section) throw new ApiError(404, 'Section not found');
  res.json({ success: true, data: { section } });
});

const Department = require('../models/Department');
const normalizeSectionKey = (sectionName, deptCode) => {
  const raw = String(sectionName || '').trim();
  if (!raw) return raw;
  if (raw === deptCode) return deptCode;
  if (raw.startsWith(`${deptCode}-`)) return raw.slice(deptCode.length + 1);
  return raw;
};

const createSection = asyncHandler(async (req, res) => {
  const { department, startSection, endSection, mode, replace } = req.body;
  if (!department) throw new ApiError(400, 'Department is required');
  // Fetch department to get its code
  const dept = await Department.findById(department);
  if (!dept) throw new ApiError(404, 'Department not found');

  const shouldReplace = replace === true || replace === 'true';
  const oldSections = shouldReplace
    ? await Section.find({ department }).select('_id name')
    : [];
  const oldSectionIds = oldSections.map((s) => s._id);
  const usersToReassign = shouldReplace && oldSectionIds.length
    ? await User.find({ section: { $in: oldSectionIds } }).select('_id section')
    : [];

  const created = [];
  const desiredNames = [];
  if (mode === 'single') {
    desiredNames.push(dept.code);
  } else {
    if (startSection === undefined || endSection === undefined) {
      throw new ApiError(400, 'Start and end section numbers are required');
    }
    const start = Number(startSection);
    const end = Number(endSection);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start) {
      throw new ApiError(400, 'Invalid section range');
    }

    for (let i = start; i <= end; i += 1) {
      desiredNames.push(String(i));
    }
  }

  let sections;
  if (shouldReplace) {
    const currentSections = await Section.find({ department }).select('_id name');
    const currentByKey = new Map(
      currentSections.map((section) => [normalizeSectionKey(section.name, dept.code), section])
    );
    const desiredKeySet = new Set(desiredNames);

    const sectionsToKeep = [];
    const sectionsToDelete = [];

    currentSections.forEach((section) => {
      const key = normalizeSectionKey(section.name, dept.code);
      if (desiredKeySet.has(key)) sectionsToKeep.push(section);
      else sectionsToDelete.push(section);
    });

    for (const name of desiredNames) {
      const existing = currentByKey.get(name);
      if (existing) continue;
      const section = await Section.create({ name: mode === 'single' ? dept.code : name, department });
      sectionsToKeep.push(section);
    }

    const reloadedSections = await Section.find({ department }).populate('department', 'name code').sort('name');

    if (usersToReassign.length) {
      const sectionByKey = new Map(
        reloadedSections.map((section) => [normalizeSectionKey(section.name, dept.code), section])
      );
      await Promise.all(usersToReassign.map(async (user) => {
        const oldSection = oldSections.find((section) => String(section._id) === String(user.section));
        if (!oldSection) return;
        const oldKey = normalizeSectionKey(oldSection.name, dept.code);
        const nextSection = sectionByKey.get(oldKey) || reloadedSections[0];
        if (nextSection) {
          await User.findByIdAndUpdate(user._id, { section: nextSection._id });
        }
      }));
    }

    if (sectionsToDelete.length) {
      await Section.deleteMany({ _id: { $in: sectionsToDelete.map((s) => s._id) } });
    }

    sections = await Section.find({ department }).populate('department', 'name code').sort('name');
  } else {
    for (const name of desiredNames) {
      const existing = await Section.findOne({ department, name });
      if (existing) continue;
      const section = await Section.create({ name: mode === 'single' ? dept.code : name, department });
      created.push(section._id);
    }
    sections = await Section.find({ _id: { $in: created } }).populate('department', 'name code').sort('name');
  }

  res.status(201).json({ success: true, message: 'Sections created', data: { sections } });
});

const updateSection = asyncHandler(async (req, res) => {
  const section = await Section.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate('department');
  if (!section) throw new ApiError(404, 'Section not found');
  res.json({ success: true, message: 'Section updated', data: { section } });
});

const deleteSection = asyncHandler(async (req, res) => {
  const section = await Section.findByIdAndDelete(req.params.id);
  if (!section) throw new ApiError(404, 'Section not found');
  res.json({ success: true, message: 'Section deleted' });
});

module.exports = { getSections, getSection, createSection, updateSection, deleteSection };
