// ============================================
// CertiTrack - Section Model
// ============================================
const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Section name is required'],
      trim: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to format section name as "<DeptCode>-<Number>"
sectionSchema.pre('save', async function (next) {
  try {
    // Populate department to access its code (e.g., 'CSE', 'CV')
    await this.populate('department');
    const dept = this.department;
    if (!dept || !dept.code) return next();
    const rawName = String(this.name || '').trim();
    if (rawName === dept.code) {
      this.name = rawName;
      return next();
    }
    if (rawName.startsWith(`${dept.code}-`)) {
      this.name = rawName;
      return next();
    }
    // If name is a single alphabetic character, convert it to its position (A->1, B->2, ...)
    const nameUpper = rawName.toUpperCase();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let numberPart = rawName;
    if (nameUpper.length === 1 && alphabet.includes(nameUpper)) {
      numberPart = alphabet.indexOf(nameUpper) + 1;
    }
    this.name = `${dept.code}-${numberPart}`;
    next();
  } catch (err) {
    next(err);
  }
});

// Compound unique index to prevent duplicate names within the same department
sectionSchema.index({ name: 1, department: 1 }, { unique: true });

module.exports = mongoose.model('Section', sectionSchema);
