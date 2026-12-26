const { publishToUser } = require("../services/realtimeEventService");
const Notification = require("../models/Notification");

/**
 * Get Logged-in User Notifications 
 */
exports.getNotifications = async (req, res) => { 
  try {
    const notifications = await Notification.find({
      receiver: req.user._id,
      type: { $ne: "message" },
    })

      .populate("sender", "fullName photo")

      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,

      total: notifications.length,

      notifications,
    });
  } catch (error) {
    res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};

/**
 * Mark Notification As Read
 */
exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOne({
      _id: notificationId,

      receiver: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,

        message: "Notification not found.",
      });
    }

    notification.isRead = true;

    await notification.save();

    await publishToUser(req.user._id, "notification-read", {
      notificationId: notification._id,
    });

    res.status(200).json({
      success: true,

      message: "Notification marked as read.",

      notification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};

/**
 * Mark All Notifications As Read
 */
exports.markAllAsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      {
        receiver: req.user._id,
        isRead: false,
        type: { $ne: "message" },
      },
      {
        $set: {
          isRead: true,
        },
      },
    );

    await publishToUser(req.user._id, "all-notifications-read", {
      updated: result.modifiedCount,
    });

    res.status(200).json({
      success: true,
      updated: result.modifiedCount,
      message: "All notifications marked as read.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};

/**
 * Delete Notification
 */
exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOneAndDelete({
      _id: notificationId,

      receiver: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,

        message: "Notification not found.",
      });
    }

    await publishToUser(req.user._id, "notification-deleted", {
      notificationId,
    });

    res.status(200).json({
      success: true,

      message: "Notification deleted.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      receiver: req.user._id,
      type: { $ne: "message" },
      isRead: false,
    });

    res.json({
      success: true,

      unread: count,
    });
  } catch (error) {
    res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};
