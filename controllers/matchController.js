const User = require("../models/User");
const Like = require("../models/Like");
const Match = require("../models/Match");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const Notification = require("../models/Notification");

const { assignModerator } = require("../services/fakeAccountAssignmentService");
const { publishToUser } = require("../services/realtimeEventService");
const { sendChatFcmNotification } = require("../services/fcmNotificationService");

const ensureNotification = async ({
  receiver,
  sender,
  type,
  title,
  message,
  data,
  dedupeField,
  dedupeValue,
}) => {
  let notification = await Notification.findOne({
    receiver,
    sender,
    type,
    [`data.${dedupeField}`]: dedupeValue,
  });
  const wasCreated = !notification;

  if (!notification) {
    notification = await Notification.create({
      receiver,
      sender,
      type,
      title,
      body: message,
      data,
    });
  }

  try {
    await publishToUser(receiver, "new-notification", notification);
  } catch (error) {
    console.error("Failed to publish notification event:", error.message);
  }

  if (wasCreated && type === "match") {
    await sendChatFcmNotification({
      receiver,
      title,
      body: message,
      data,
    });
  }

  return notification;
};

const publishMatchEvent = async (receiver, data) => {
  try {
    await publishToUser(receiver, "new-match", data);
  } catch (error) {
    console.error("Failed to publish new-match event:", error.message);
  }
};

const ensureMatchNotifications = async ({
  match,
  chatId,
  user,
  targetUser,
  userId,
  targetUserId,
}) =>
  Promise.all([
    ensureNotification({
      receiver: targetUserId,
      sender: userId,
      type: "match",
      title: "It's a Match! ❤️",
      message: `${user.fullName} matched with you.`,
      data: { matchId: match._id, chatId, userId },
      dedupeField: "matchId",
      dedupeValue: match._id,
    }),
    ensureNotification({
      receiver: userId,
      sender: targetUserId,
      type: "match",
      title: "It's a Match! ❤️",
      message: `${targetUser.fullName} matched with you.`,
      data: { matchId: match._id, chatId, userId: targetUserId },
      dedupeField: "matchId",
      dedupeValue: match._id,
    }),
  ]);

const ensureNotification = async ({
  receiver,
  sender,
  type,
  title,
  message,
  data,
  dedupeField,
  dedupeValue,
}) => {
  const notification =
    (await Notification.findOne({
      receiver,
      sender,
      type,
      [`data.${dedupeField}`]: dedupeValue,
    })) ||
    (await Notification.create({
      receiver,
      sender,
      type,
      title,
      body: message,
      data,
    }));

  try {
    await publishToUser(receiver, "new-notification", notification);
  } catch (error) {
    console.error("Failed to publish notification event:", error.message);
  }

  return notification;
};

const publishMatchEvent = async (receiver, data) => {
  try {
    await publishToUser(receiver, "new-match", data);
  } catch (error) {
    console.error("Failed to publish new-match event:", error.message);
  }
};

const ensureMatchNotifications = async ({
  match,
  chatId,
  user,
  targetUser,
  userId,
  targetUserId,
}) =>
  Promise.all([
    ensureNotification({
      receiver: targetUserId,
      sender: userId,
      type: "match",
      title: "It's a Match! ❤️",
      message: `${user.fullName} matched with you.`,
      data: { matchId: match._id, chatId, userId },
      dedupeField: "matchId",
      dedupeValue: match._id,
    }),
    ensureNotification({
      receiver: userId,
      sender: targetUserId,
      type: "match",
      title: "It's a Match! ❤️",
      message: `${targetUser.fullName} matched with you.`,
      data: { matchId: match._id, chatId, userId: targetUserId },
      dedupeField: "matchId",
      dedupeValue: match._id,
    }),
  ]);

/**
 * Like a user or create a match
 */
exports.likeUser = async (req, res) => {
  try {
    const userId = req.user._id;
    const { targetUserId } = req.body;

    // Validation
    if (!userId || !targetUserId) {
      return res.status(400).json({
        success: false,
        message: "Both user IDs are required.",
      });
    }

    // Cannot like yourself
    if (userId.toString() === targetUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot like yourself.",
      });
    }

    // Check users concurrently to save time
    const [user, targetUser] = await Promise.all([
      User.findById(userId),
      User.findById(targetUserId),
    ]);

    if (!user || !targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Already liked?
    const existingLike = await Like.findOne({
      fromUser: userId,
      toUser: targetUserId,
    });

    if (existingLike) {
      if (existingLike.status === "pending") {
        await ensureNotification({
          receiver: targetUserId,
          sender: userId,
          type: "like",
          title: "Someone liked you ❤️",
          message: `${user.fullName} liked your profile.`,
          data: { userId },
          dedupeField: "userId",
          dedupeValue: userId,
        });
      } else if (existingLike.status === "matched") {
        const existingMatch = await Match.findOne({
          users: { $all: [userId, targetUserId], $size: 2 },
          status: "active",
        });
        if (existingMatch?.chatId) {
          await ensureMatchNotifications({
            match: existingMatch,
            chatId: existingMatch.chatId,
            user,
            targetUser,
            userId,
            targetUserId,
          });
          await Promise.all([
            publishMatchEvent(userId, {
              matchId: existingMatch._id,
              chatId: existingMatch.chatId,
              user: targetUser,
            }),
            publishMatchEvent(targetUserId, {
              matchId: existingMatch._id,
              chatId: existingMatch.chatId,
              user,
            }),
          ]);
        }
      }

      return res.status(400).json({
        success: false,
        status: existingLike.status,
        message: "You already liked this user.",
      });
    }

    // ======================================
    // Check if the other user already liked me
    // ======================================
    const reverseLike = await Like.findOne({
      fromUser: targetUserId,
      toUser: userId,
    });

    // ======================================
    // NO REVERSE LIKE
    // ======================================
    if (!reverseLike) {
      // Create pending like
      await Like.create({
        fromUser: userId,
        toUser: targetUserId,
        status: "pending",
      });

      // Send notification
      await ensureNotification({
        receiver: targetUserId,
        sender: userId,
        type: "like",
        title: "Someone liked you ❤️",
        message: `${user.fullName} liked your profile.`,
        data: { userId },
        dedupeField: "userId",
        dedupeValue: userId,
      });

      return res.status(200).json({
        success: true,
        status: "pending",
        message: "Like sent successfully.",
      });
    }

    // ======================================
    // REVERSE LIKE EXISTS
    // Create match here...
    // ======================================

    // -------------------------------------------------
    // MUTUAL LIKE
    // -------------------------------------------------
    const existingMatch = await Match.findOne({
      users: { $all: [userId, targetUserId], $size: 2 },
    });

    if (existingMatch) {
      if (existingMatch.status === "active" && existingMatch.chatId) {
        await ensureMatchNotifications({
          match: existingMatch,
          chatId: existingMatch.chatId,
          user,
          targetUser,
          userId,
          targetUserId,
        });
        await Promise.all([
          publishMatchEvent(userId, {
            matchId: existingMatch._id,
            chatId: existingMatch.chatId,
            user: targetUser,
          }),
          publishMatchEvent(targetUserId, {
            matchId: existingMatch._id,
            chatId: existingMatch.chatId,
            user,
          }),
        ]);
      }

      return res.status(400).json({
        success: false,
        status: "already-matched",
        message: "Users are already matched.",
        matchId: existingMatch._id,
        chatId: existingMatch.chatId,
      });
    }

    // Save current like
    await Like.create({
      fromUser: userId,
      toUser: targetUserId,
      status: "matched",
    });

    // Update reverse like atomically
    reverseLike.status = "matched";
    await reverseLike.save();

    // Create Match
    const match = await Match.create({
      users: [userId, targetUserId],
      status: "active",
    });

    // Create Chat
    const chat = await Chat.create({
      participants: [userId, targetUserId],
      match: match._id,
    });

    // Save chat inside match
    match.chatId = chat._id;
    await match.save();

    // ======================================
    // Assign moderator if one user is fake
    // ======================================
    // ======================================
    // Assign moderator if one user is fake
    // ======================================

    let assignment = null;

    console.log("========== ACCOUNT TYPE CHECK ==========");
    console.log("Current user:", {
      id: user._id.toString(),
      name: user.fullName,
      accountType: user.accountType,
      role: user.role,
    });

    console.log("Target user:", {
      id: targetUser._id.toString(),
      name: targetUser.fullName,
      accountType: targetUser.accountType,
      role: targetUser.role,
    });

    if (user.accountType === "fake" || targetUser.accountType === "fake") {
      const fakeUser = user.accountType === "fake" ? user : targetUser;

      const realUser = user.accountType === "real" ? user : targetUser;

      console.log("================================");
      console.log("FAKE ACCOUNT MATCH DETECTED");
      console.log("Fake user:", fakeUser._id.toString());
      console.log("Real user:", realUser._id.toString());
      console.log("Chat:", chat._id.toString());
      console.log("================================");

      try {
        console.log("🔄 Calling assignModerator() with fakeUserId, realUserId, chatId...");

        assignment = await assignModerator({
          fakeUserId: fakeUser._id,
          realUserId: realUser._id,
          chatId: chat._id,
        });

        console.log("✅ ASSIGNMENT CREATED:");
        console.log(assignment);
      } catch (error) {
        console.error("❌ MODERATOR ASSIGNMENT ERROR:");
        console.error(error);
      }
    } else {
      console.log("⚠️ NO FAKE ACCOUNT DETECTED");
    }

    console.log("Creating match notifications...");

    await ensureMatchNotifications({
      match,
      chatId: chat._id,
      user,
      targetUser,
      userId,
      targetUserId,
    });

    await Promise.all([
      publishMatchEvent(userId, {
        matchId: match._id,
        chatId: chat._id,
        user: targetUser,
      }),
      publishMatchEvent(targetUserId, {
        matchId: match._id,
        chatId: chat._id,
        user,
      }),
    ]);

    console.log("Match notifications created.");

    return res.status(201).json({
      success: true,
      status: "matched",
      message: "Congratulations! It's a match.",
      matchId: match._id,
      chatId: chat._id,
      match,
      chat,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get all matches for a user
 */
exports.getMatches = async (req, res) => {
  try {
    const userId = req.user._id;

    const matches = await Match.find({
      users: userId,
      status: "active",
    })
      .populate({
        path: "users",
        select: "fullName age location photo badge bio status",
      })
      .populate({
        path: "chatId",
        populate: {
          path: "lastMessage",
          select: "message messageType sender createdAt",
        },
      });

    console.log("========= MATCHES =========");

    matches.forEach((match) => {
      if (Array.isArray(match.users)) {
        console.log(
          match.users
            .filter(Boolean)
            .map((user) => ({
              name: user.fullName || "Unknown",
              status: user.status || "offline",
            })),
        );
      }
    });

    const chatIds = matches
      .map((match) => match.chatId?._id || match.chatId)
      .filter(Boolean);
    const unreadMessages = await Message.aggregate([
      {
        $match: {
          chat: { $in: chatIds },
          receiver: userId,
          seen: false,
        },
      },
      {
        $group: {
          _id: "$chat",
          count: { $sum: 1 },
        },
      },
    ]);
    const unreadCountsByChat = new Map(
      unreadMessages.map((entry) => [entry._id.toString(), entry.count]),
    );

    // ============================
    // ADD THE CODE HERE
    // ============================
    const formattedMatches = matches.map((match) => {
      const otherUser = Array.isArray(match.users)
        ? match.users.find(
            (user) =>
              user &&
              user._id &&
              user._id.toString() !== req.user._id.toString(),
          )
        : null;

      const rawChatId = match.chatId?._id || match.chatId;
      const chatIdStr = rawChatId ? rawChatId.toString() : null;

      return {
        _id: match._id,
        chatId: rawChatId || null,
        user: otherUser || null,
        lastMessage:
          match.chatId?.lastMessage?.message ||
          (match.chatId?.lastMessage?.messageType
            ? {
                image: "Photo",
                audio: "Audio message",
                video: "Video",
              }[match.chatId.lastMessage.messageType]
            : null) ||
          "No messages yet",
        lastMessageAt: match.chatId?.lastMessage?.createdAt || null,
        lastMessageId: match.chatId?.lastMessage?._id || null,
        unreadCount: chatIdStr ? (unreadCountsByChat.get(chatIdStr) || 0) : 0,
      };
    });

    // ============================
    // RETURN THE FORMATTED DATA
    // ============================
    res.status(200).json({
      success: true,
      totalMatches: formattedMatches.length,
      matches: formattedMatches,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Remove Match
 */
exports.removeMatch = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await Match.findById(matchId);

    // Check match existence before reading properties
    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    // Verify user authorization
    const isParticipant = match.users.some(
      (id) => id.toString() === req.user._id.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    match.status = "unmatched";
    match.unmatchedAt = new Date();
    await match.save();

    // Update both Like records
    await Like.updateMany(
      {
        $or: [
          { fromUser: match.users[0], toUser: match.users[1] },
          { fromUser: match.users[1], toUser: match.users[0] },
        ],
      },
      {
        status: "unmatched",
      },
    );

    // Deactivate associated chat room safely
    if (match.chatId) {
      await Chat.findByIdAndUpdate(match.chatId, {
        isActive: false,
      });
    }

    await Promise.all(
      match.users.map((userId) =>
        publishToUser(userId, "match-removed", {
        matchId: match._id,
        chatId: match.chatId,
        }),
      ),
    );

    res.status(200).json({
      success: true,
      message: "Users unmatched successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get a single match by id
 */
exports.getMatch = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await Match.findById(matchId)
      .populate({
        path: "users",
        select: "fullName age location photo badge bio status",
      })
      .populate("chatId")
      .populate("lastMessage");

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    const isParticipant = match.users.some(
      (u) => u._id.toString() === req.user._id.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    res.status(200).json({
      success: true,
      match,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};