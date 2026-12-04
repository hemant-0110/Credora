const Notification = require("../models/Notification");
const { AppError, asyncHandler } = require("../utils/errors");

// GET /api/notifications
exports.getNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly = "false", limit = 30 } = req.query;
  const query = { user: req.user._id };
  if (unreadOnly === "true") {
    query.isRead = false;
  }

  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).limit(limitNum).lean(),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  res.json({
    notifications,
    unreadCount,
  });
});

// PUT /api/notifications/:id/read
exports.markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );

  if (!notification) {
    throw new AppError(404, "Notification not found.", "NOTIFICATION_NOT_FOUND");
  }

  res.json(notification);
});

// PUT /api/notifications/read-all
exports.markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );
  res.json({ message: "All notifications marked as read." });
});

// DELETE /api/notifications/:id
exports.deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!deleted) {
    throw new AppError(404, "Notification not found.", "NOTIFICATION_NOT_FOUND");
  }
  res.json({ message: "Notification deleted." });
});
