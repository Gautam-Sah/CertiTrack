// ============================================
// CertiTrack - Notification Controller
// ============================================
const Notification = require('../models/Notification');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

const createNotification = async ({ user, type, title, message, certificate }) => {
  return Notification.create({
    user,
    type,
    title,
    message,
    certificate,
  });
};

/**
 * @desc    Get current user's notifications
 * @route   GET /api/notifications
 * @access  Private
 */
const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .populate('certificate', 'certificateName status courseName')
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    data: {
      notifications,
      unreadCount: notifications.filter((notification) => !notification.read).length,
    },
  });
});

/**
 * @desc    Mark notification as read
 * @route   PATCH /api/notifications/:id/read
 * @access  Private
 */
const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  if (notification.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to update this notification');
  }

  notification.read = true;
  notification.readAt = new Date();
  await notification.save();

  res.status(200).json({
    success: true,
    message: 'Notification marked as read',
    data: { notification },
  });
});

/**
 * @desc    Mark all notifications as read
 * @route   PATCH /api/notifications/read-all
 * @access  Private
 */
const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true, readAt: new Date() } }
  );

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
  });
});

module.exports = {
  createNotification,
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
