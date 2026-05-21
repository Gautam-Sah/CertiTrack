// ============================================
// CertiTrack - Activity Log Service
// ============================================
const ActivityLog = require('../models/ActivityLog');

/**
 * Create an activity log entry
 */
const logActivity = async ({
  userId,
  action,
  description,
  targetModel,
  targetId,
  ipAddress,
}) => {
  try {
    await ActivityLog.create({
      user: userId,
      action,
      description,
      targetModel,
      targetId,
      ipAddress,
    });
  } catch (error) {
    // Don't let logging errors break the main flow
    console.error('Activity log error:', error.message);
  }
};

/**
 * Get activity logs with pagination
 */
const getActivityLogs = async ({ page = 1, limit = 20, userId, action }) => {
  const query = {};
  if (userId) query.user = userId;
  if (action) query.action = action;

  const logs = await ActivityLog.find(query)
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const total = await ActivityLog.countDocuments(query);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

module.exports = { logActivity, getActivityLogs };
