let io;

const userRoom = (userId) => `user:${userId}`;

const setSocketServer = (socketServer) => {
  io = socketServer;
};

const emitToUser = async (userId, type, data) => {
  if (!io) {
    console.warn("[Socket.IO] Cannot emit before server initialization.", {
      type,
    });
    return false;
  }
  if (!userId || !type) {
    throw new Error("A realtime socket event requires a recipient and type.");
  }

  io.to(userRoom(userId.toString())).emit("chat:event", { type, data });
};

module.exports = {
  emitToUser,
  setSocketServer,
};
