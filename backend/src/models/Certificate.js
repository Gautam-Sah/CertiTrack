// ============================================
// CertiTrack - Certificate Model
// ============================================
const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader reference is required'],
    },
    studentName: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
    },
    usn: {
      type: String,
      required: [true, 'USN/Roll Number is required'],
      trim: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: 1,
      max: 8,
    },
    courseName: {
      type: String,
      required: [true, 'Course name is required'],
      trim: true,
    },
    certificateName: {
      type: String,
      required: [true, 'Certificate name is required'],
      trim: true,
    },
    certificateType: {
      type: String,
      required: [true, 'Certificate type is required'],
      enum: [
        'Academic',
        'Sports',
        'Cultural',
        'Technical',
        'Workshop',
        'Seminar',
        'Internship',
        'Online Course',
        'Competition',
        'Other',
      ],
    },
    issueDate: {
      type: Date,
      required: [true, 'Issue date is required'],
    },
    issuedBy: {
      type: String,
      required: [true, 'Issuing organization is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    fileUrl: {
      type: String,
      required: [true, 'Certificate file URL is required'],
    },
    fileKey: {
      type: String,
      required: [true, 'File key is required for S3 operations'],
    },
    fileType: {
      type: String,
      enum: ['pdf', 'jpg', 'jpeg', 'png'],
    },
    fileSize: {
      type: Number, // in bytes
    },
    previewImageUrl: {
      type: String,
    },
    previewImageKey: {
      type: String,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    reviewNote: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for filtering and searching
certificateSchema.index({ uploadedBy: 1, status: 1 });
certificateSchema.index({ department: 1, section: 1 });
certificateSchema.index({ certificateType: 1 });
certificateSchema.index({ semester: 1 });
certificateSchema.index({ createdAt: -1 });
certificateSchema.index({ studentName: 'text', certificateName: 'text', usn: 'text' });

module.exports = mongoose.model('Certificate', certificateSchema);
