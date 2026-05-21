// ============================================
// CertiTrack - Activity Log Model
// ============================================
const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'LOGIN',
        'LOGOUT',
        'REGISTER',
        'CERTIFICATE_UPLOAD',
        'CERTIFICATE_UPDATE',
        'CERTIFICATE_DELETE',
        'CERTIFICATE_APPROVE',
        'CERTIFICATE_REJECT',
        'USER_CREATE',
        'USER_UPDATE',
        'USER_DELETE',
        'PASSWORD_RESET',
        'PROFILE_UPDATE',
      ],
    },
    description: {
      type: String,
      required: true,
    },
    targetModel: {
      type: String,
      enum: ['User', 'Certificate', 'Department', 'Course', 'Section'],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    ipAddress: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
