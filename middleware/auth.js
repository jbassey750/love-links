const jwt = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.tokenExpiresAt = decoded.exp ? decoded.exp * 1000 : null;

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role === "moderator") {
      const status = user.subscription?.moderatorAccountStatus || "active";
      if (status !== "active") {
        return res.status(403).json({
          success: false,
          message:
            status === "suspended"
              ? "Your moderator account has been suspended."
              : "Your moderator account has been deactivated.",
        });
      }
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Auth middleware error:", error.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};
