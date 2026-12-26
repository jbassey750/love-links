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
