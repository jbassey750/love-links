const Message = require("../models/Message");

const countUnreadConversations = async (userId) => {
  if (!userId) throw new Error("A user is required to count unread conversations.");

  const chatIds = await Message.distinct("chat", {
    receiver: userId,
    seen: false,
    deletedForEveryone: false,
  });
  return chatIds.length;
};

module.exports = { countUnreadConversations };
