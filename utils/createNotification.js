const Notification = require("../models/Notification");
const { publishToUser } = require("../services/realtimeEventService");
const { sendChatFcmNotification } = require("../services/fcmNotificationService");

const createNotification = async ({
  receiver,
  sender = null,
  type,
  title,
  message,
  body,
  data = {},
}) => {
  const notificationBody = body || message || title;

  const notification = await Notification.create({
    receiver,
    sender,
    type,
    title,
    body: notificationBody,
    data,
  });

  if (type !== "message") {
    try {
      await publishToUser(receiver, "new-notification", notification);
    } catch (error) {
      console.error("Failed to publish notification event:", error.message);
    }
  }

  if (type === "message" || type === "match") {
    await sendChatFcmNotification({
      receiver,
      title,
      body: notificationBody,
      data,
    });
  }

  return notification;
};

module.exports = createNotification;