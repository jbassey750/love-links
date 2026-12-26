const express = require("express");

const router = express.Router();

const upload = require("../middleware/upload");
const signupPhotoUpload = (req, res, next) => {
  upload.single("photo")(req, res, (error) => {
    if (!error) return next();

    console.error("[Signup] Photo upload rejected:", {
      name: error.name,
      code: error.code,
      message: error.message,
    });

    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      success: false,
      message: error.message,
    });
  });
};

const protect  = require("../middleware/auth");
const {
  authLimiter,
  passwordResetLimiter,
} = require("../middleware/rateLimiters");

const {
  signup,
  login,
  logout,
  moderatorLogin,
   forgotPassword,
  resetPassword,
} = require("../controllers/authController"); 

router.post(
  "/signup",
  signupPhotoUpload,
  signup,
);

router.post("/login", authLimiter, login);

router.post("/moderator-login", authLimiter, moderatorLogin);

// Logout
// POST /api/auth/logout
router.post("/logout", protect, logout);


// Password reset
router.post("/forgot-password", passwordResetLimiter, forgotPassword);

router.post("/reset-password/:token", passwordResetLimiter, resetPassword);

module.exports = router;