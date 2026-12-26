const requireModerator = (req, res, next) => {
  if (req.user.role !== "moderator") {
    return res.status(403).json({
      success: false,
      message: "Moderator access required.",
    });
  }

  const status = req.user.subscription?.moderatorAccountStatus || "active";
  if (status !== "active") {
    return res.status(403).json({
      success: false,
      message:
        status === "suspended"
          ? "Your moderator account has been suspended."
          : "Your moderator account has been deactivated.",
    });
  }

  next();
};

module.exports = requireModerator;