const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const User = require("../models/User");
const checkChatPoints = require("../middleware/checkChatPoints");
const { sendMessage } = require("../controllers/messageController");
const { replyAsFakeUser } = require("../controllers/moderatorController");
const { setSocketServer } = require("../services/realtimeSocketService");

const MESSAGE_RATE_WINDOW_MS = 15 * 60 * 1000;
const MESSAGE_RATE_LIMIT = 300;

const createResponse = (resolve) => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    resolve({ statusCode: this.statusCode, body });
    return this;
  },
});

const invokeMiddleware = (middleware, req) =>
  new Promise((resolve, reject) => {
    const res = createResponse((result) => resolve({ ...result, rejected: true }));
    Promise.resolve(
      middleware(req, res, () => resolve({ rejected: false })),
    ).catch(reject);
  });

const invokeController = (controller, req) =>
  new Promise((resolve, reject) => {
    const res = createResponse(resolve);
    Promise.resolve(controller(req, res)).catch(reject);
  });

const canSendMessage = (socket) => {
  const now = Date.now();
  const window = socket.data.messageRateWindow;
  if (!window || now >= window.resetAt) {
    socket.data.messageRateWindow = {
      count: 1,
      resetAt: now + MESSAGE_RATE_WINDOW_MS,
    };
    return true;
  }
  if (window.count >= MESSAGE_RATE_LIMIT) return false;
  window.count += 1;
  return true;
};

const initializeSocketServer = (server, allowedOrigins) => {
  const socketServer = new Server(server, {
    cors: {
      origin: [...allowedOrigins],
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  socketServer.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== "string" || !token) {
        return next(new Error("Authentication required."));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user) return next(new Error("User not found."));

      if (user.role === "moderator") {
        const status = user.subscription?.moderatorAccountStatus || "active";
        if (status !== "active") {
          return next(new Error("Moderator account is not active."));
        }
      }

      socket.data.user = user;
      socket.data.tokenExpiresAt = decoded.exp ? decoded.exp * 1000 : null;
      return next();
    } catch (error) {
      return next(new Error("Invalid or expired token."));
    }
  });

  socketServer.on("connection", (socket) => {
    socket.join(`user:${socket.data.user._id}`);
    const tokenExpiryInterval = socket.data.tokenExpiresAt
      ? setInterval(() => {
          if (Date.now() >= socket.data.tokenExpiresAt) {
            socket.disconnect(true);
          }
        }, 60 * 1000)
      : null;
    tokenExpiryInterval?.unref?.();
    socket.on("disconnect", () => clearInterval(tokenExpiryInterval));

    socket.on("chat:send-message", async (payload, acknowledge) => {
      if (typeof acknowledge !== "function") return;
      if (!canSendMessage(socket)) {
        acknowledge({
          statusCode: 429,
          success: false,
          message: "Too many messages. Please try again later.",
        });
        return;
      }

      if (
        !payload ||
        typeof payload.chatId !== "string" ||
        typeof payload.message !== "string" ||
        (payload.messageType && payload.messageType !== "text")
      ) {
        acknowledge({
          statusCode: 400,
          success: false,
          message: "A chat ID and text message are required.",
        });
        return;
      }

      const req = {
        body: { ...payload, messageType: "text" },
        user: socket.data.user,
      };

      try {
        const pointCheck = await invokeMiddleware(checkChatPoints, req);
        if (pointCheck.rejected) {
          acknowledge({ statusCode: pointCheck.statusCode, ...pointCheck.body });
          return;
        }

        const result = await invokeController(sendMessage, req);
        acknowledge({ statusCode: result.statusCode, ...result.body });
      } catch (error) {
        console.error("[Socket.IO] Message send failed:", error.message);
        acknowledge({
          statusCode: 500,
          success: false,
          message: "Unable to send message.",
        });
      }
    });

    socket.on("moderator:reply", async (payload, acknowledge) => {
      if (typeof acknowledge !== "function") return;
      if (socket.data.user.role !== "moderator") {
        acknowledge({
          statusCode: 403,
          success: false,
          message: "Moderator access required.",
        });
        return;
      }
      if (!canSendMessage(socket)) {
        acknowledge({
          statusCode: 429,
          success: false,
          message: "Too many messages. Please try again later.",
        });
        return;
      }
      if (
        !payload ||
        typeof payload.assignmentId !== "string" ||
        typeof payload.message !== "string" ||
        (payload.messageType && payload.messageType !== "text")
      ) {
        acknowledge({
          statusCode: 400,
          success: false,
          message: "An assignment ID and text message are required.",
        });
        return;
      }

      try {
        const result = await invokeController(replyAsFakeUser, {
          body: { ...payload, messageType: "text" },
          user: socket.data.user,
        });
        acknowledge({ statusCode: result.statusCode, ...result.body });
      } catch (error) {
        console.error("[Socket.IO] Moderator reply failed:", error.message);
        acknowledge({
          statusCode: 500,
          success: false,
          message: "Unable to send moderator reply.",
        });
      }
    });
  });

  setSocketServer(socketServer);
  return socketServer;
};

module.exports = initializeSocketServer;
