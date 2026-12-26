const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

const createLimiter = (options) =>
  rateLimit({
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip),
    ...options,
  });

const globalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  statusCode: 429,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const ip = ipKeyGenerator(req.ip);
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase().slice(0, 254)
        : "unknown";
    return `${ip}:${email}`;
  },
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

const passwordResetLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Too many password reset requests. Please try again later.",
  },
});

const otpLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  statusCode: 429,
  keyGenerator: (req) => {
    const ip = ipKeyGenerator(req.ip);
    const subject =
      (typeof req.body?.otpChallenge === "string" && req.body.otpChallenge) ||
      (typeof req.body?.userId === "string" && req.body.userId) ||
      "unknown";
    return `${ip}:${subject.slice(0, 128)}`;
  },
  message: {
    success: false,
    message: "Too many verification code requests. Please try again later.",
  },
});

module.exports = {
  globalLimiter,
  authLimiter,
  passwordResetLimiter,
  otpLimiter,
};
