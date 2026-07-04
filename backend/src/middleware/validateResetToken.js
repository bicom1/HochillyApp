const jwt = require("jsonwebtoken");

const validateResetToken = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : req.body.resetToken;

  if (!token) {
    return res.status(401).json({ msg: "Reset token is required" });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ msg: "Server misconfiguration" });
    }

    const payload = jwt.verify(token, secret);
    if (payload.purpose !== "password_reset") {
      return res.status(401).json({ msg: "Invalid reset token" });
    }

    req.resetUser = {
      email: payload.email,
      uid: payload.sub,
    };
    next();
  } catch (err) {
    const msg =
      err.name === "TokenExpiredError"
        ? "Reset session expired. Please verify OTP again."
        : "Invalid reset token";
    return res.status(401).json({ msg });
  }
};

module.exports = { validateResetToken };
