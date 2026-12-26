const express = require("express");

const router = express.Router();
const protect = require("../middleware/auth");

const {
  verifyOTP,
  sendOTP,
} = require("../controllers/otpController");
const { otpLimiter } = require("../middleware/rateLimiters");

router.post("/send", otpLimiter, sendOTP);
router.post("/verify", otpLimiter, verifyOTP); 
// router.post("/resend", resendOTP);

module.exports = router; 