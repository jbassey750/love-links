const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("../config/swagger");
const { globalLimiter } = require("../middleware/rateLimiters");

const authRoutes = require("../routers/authRoutes");
const matchRoutes = require("../routers/matchRoutes");
const chatRoutes = require("../routers/chatRoutes");
const messageRoutes = require("../routers/messageRoutes");
const notificationRoutes = require("../routers/NotificationRoutes");
const packageRoutes = require("../routers/packageRoutes");
const pointPackageRoutes = require("../routers/pointPackageRoutes");
const paymentRoutes = require("../routers/paymentRoutes");
const webhookRoutes = require("../routers/webhookRoutes");
const profileRoutes = require("../routers/ProfileRoutes");
const discoverRoutes = require("../routers/discoverRoutes");
const updateLocationRoutes = require("../routers/updateLocationRoutes");
const adminRoutes = require("../routers/adminRoutes");
const moderatorRoutes = require("../routers/moderatorRoutes");
const diaryRoutes = require("../routers/diaryRoutes");
const datePlanRoutes = require("../routers/datePlanRoutes");
const otpRoutes = require("../routers/otpRoutes");
const eventRoutes = require("../routers/eventRoutes");

const moderatorStatsRoutes = require("../routers/moderatorStatsRoutes");

const app = express();

app.disable("x-powered-by");
const trustProxySetting = String(process.env.TRUST_PROXY || "").trim().toLowerCase();
app.set("trust proxy", ["true", "1"].includes(trustProxySetting) ? 1 : false);

console.log("CLIENT_URL:", process.env.CLIENT_URL);

const allowedOrigins = new Set([
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5000",
  "https://enamora-app.com",
  "https://e-chat.miinify.com",
].filter(Boolean).map((origin) => origin.replace(/\/+$/, "")));
app.locals.allowedOrigins = [...allowedOrigins];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = String(origin).replace(/\/+$/, "");
    if (allowedOrigins.has(normalizedOrigin)) {
      return callback(null, true);
    }

    const error = new Error("Origin not allowed by CORS");
    error.code = "CORS_NOT_ALLOWED";
    error.status = 403;

    return callback(error);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Origin",
    "X-Requested-With",
    "Content-Type",
    "Accept",
    "Authorization",
    "Last-Event-ID",
  ],
};

app.use(cors(corsOptions));

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));


app.use(globalLimiter);
      
                       
app.use((req, res, next) => {
  if (
    req.method === "OPTIONS" &&
    req.originalUrl.includes("/notifications/read-all")
  ) {
    console.log("READ-ALL PREFLIGHT:", {
      origin: req.headers.origin,
      requestedMethod: req.headers["access-control-request-method"],
      requestedHeaders: req.headers["access-control-request-headers"],
    });
  }

  next();
});


app.use((req, res, next) => {
  console.log("[Backend] request", {
    method: req.method,
    url: req.originalUrl,
    origin: req.headers.origin,
  });

  res.on("finish", () => {
    console.log("[Backend] response", {
      method: req.method,
      url: req.originalUrl, 
      status: res.statusCode,
    });
  });

  next();
});
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "32kb" }));
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LoveLink API is running",
  });
});

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get("/api/docs.json", (req, res) => {
  res.json(swaggerDocument);
});

app.use("/api/auth", authRoutes);
app.use("/api/discover", discoverRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/points", pointPackageRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/users/location", updateLocationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/moderator", moderatorRoutes);
app.use("/api/moderator", moderatorStatsRoutes);
app.use("/api/diary", diaryRoutes);
app.use("/api/date-plans", datePlanRoutes);
app.use("/api/otp", otpRoutes);
app.use("/api/events", eventRoutes);

app.use((error, req, res, next) => {
  if (error?.code === "CORS_NOT_ALLOWED") {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed by CORS.",
    });
  }

  console.error("[Express] Unhandled request error:", {
    method: req.method,
    url: req.originalUrl,
    message: error?.message,
  });

  return res.status(error?.status || 500).json({
    success: false,
    message: "Server request failed.",
  });
});

module.exports = app;
