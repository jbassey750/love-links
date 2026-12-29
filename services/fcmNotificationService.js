const User = require("../models/User");
const { getMessaging } = require("../config/firebase-config");

const INVALID_FCM_ERRORS = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

const normalizeFcmData = (data = {}) =>
  Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, String(value)]),
  );

const sendChatFcmNotification = async ({ receiver, title, body, data = {} }) => {
  try {
    const user = await User.findById(receiver).select("+fcmTokens");
    const tokens = [...new Set((user?.fcmTokens || []).filter(Boolean))];

    if (!tokens.length) {
      console.warn("[FCM] No registered device tokens for recipient.", {
        receiver: receiver?.toString?.() || receiver,
      });
      return { sent: 0, failed: 0, invalidTokens: [] };
    }

    const messaging = getMessaging();
    const result = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: normalizeFcmData({
        ...data,
        notificationType: "chat",
      }),
      webpush: {
        notification: {
          title,
          body,
          icon: "/favicon.svg",
        },
        fcmOptions: {
          link: data?.chatId ? `/chat/${data.chatId}` : "/notifications",
        },
      },
      android: { priority: "high" },
      apns: {
        payload: {
          aps: { sound: "default" },
        },
      },
    });

    const invalidTokens = [];
    result.responses.forEach((response, index) => {
      if (response.success) return;

      const code = response.error?.code;
      if (INVALID_FCM_ERRORS.has(code)) {
        invalidTokens.push(tokens[index]);
      } else {
        console.error("[FCM] Push delivery failed:", {
          code,
          message: response.error?.message,
        });
      }
    });

    if (invalidTokens.length) {
      await User.updateOne(
        { _id: receiver },
        { $pull: { fcmTokens: { $in: invalidTokens } } },
      );
    }

    return {
      sent: result.successCount,
      failed: result.failureCount,
      invalidTokens,
    };
  } catch (error) {
    console.error("[FCM] Push delivery error:", {
      code: error?.code,
      message: error?.message,
    });
    return { sent: 0, failed: 0, error };
  }
};

module.exports = { sendChatFcmNotification };
