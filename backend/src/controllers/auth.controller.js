const jwt = require("jsonwebtoken");
const { getAuth } = require("../config/firebase");
const {
  sendOtpEmail,
  sendProfileEmail,
  sendOrderStatusEmail,
} = require("../services/mail.service");
const otpStore = require("../services/otpStore.service");
const {
  generateOtp,
  hashOtp,
  verifyOtpHash,
  getExpiryDate,
  isExpired,
  canResend,
  toMillis,
  MAX_ATTEMPTS,
  RESEND_COOLDOWN_MS,
} = require("../utils/otp.util");

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const findFirebaseUserByEmail = async (email) => {
  try {
    const user = await getAuth().getUserByEmail(email);
    return user;
  } catch (err) {
    if (err.code === "auth/user-not-found") return null;
    throw err;
  }
};

const issueResetToken = (email, uid) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");

  return jwt.sign(
    { email, sub: uid, purpose: "password_reset" },
    secret,
    { expiresIn: process.env.JWT_RESET_EXPIRES_IN || "10m" }
  );
};

/** Create OTP, store in Firestore, send via Resend */
const createAndSendOtp = async (email, firebaseUser, isResend = false) => {
  const existing = await otpStore.getOtpRecord(email);

  if (isResend && existing && !canResend(existing)) {
    const waitSec = Math.ceil(
      (RESEND_COOLDOWN_MS - (Date.now() - toMillis(existing.lastSentAt))) / 1000
    );
    const err = new Error(`Please wait ${waitSec}s before requesting a new code`);
    err.status = 429;
    throw err;
  }

  const otp = generateOtp();
  const otpHash = await hashOtp(otp);
  const expiresAt = getExpiryDate();

  await otpStore.saveOtpRecord(email, {
    otpHash,
    firebaseUid: firebaseUser.uid,
    expiresAt,
    attempts: 0,
    lastSentAt: new Date(),
  });

  await sendOtpEmail(email, otp);
};

/** POST /api/auth/forgot-password/send-otp */
exports.sendOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({ msg: "Email is required" });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ msg: "Please enter a valid email address" });
    }

    const firebaseUser = await findFirebaseUserByEmail(email);
    if (!firebaseUser) {
      return res.status(404).json({
        msg: "No account found with this email. Please sign up first.",
      });
    }

    if (firebaseUser.providerData?.some((p) => p.providerId === "google.com")) {
      const hasPassword = firebaseUser.providerData.some(
        (p) => p.providerId === "password"
      );
      if (!hasPassword) {
        return res.status(400).json({
          msg: "This account uses Google sign-in. Sign in with Google or contact support.",
        });
      }
    }

    await createAndSendOtp(email, firebaseUser, false);

    return res.json({
      msg: "A 6-digit verification code has been sent to your email.",
      expiresInMinutes: Number(process.env.OTP_EXPIRY_MINUTES) || 5,
    });
  } catch (err) {
    console.error("[sendOtp]", err);
    let msg = err.message || "Failed to send verification code";
    if (/535|BadCredentials|Username and Password not accepted/i.test(msg)) {
      msg =
        "Email provider misconfigured. Use Resend only — leave EMAIL_USER/EMAIL_PASS empty in backend/.env and restart the server.";
    } else if (/not verified|only send testing emails|Cannot email this address/i.test(msg)) {
      msg =
        "OTP emails to this address need a verified domain. Open https://resend.com/domains , verify houseofchilli.pk, then restart the backend.";
    }
    return res.status(err.status || 500).json({ msg });
  }
};

/** POST /api/auth/forgot-password/resend-otp */
exports.resendOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({ msg: "Email is required" });
    }

    const firebaseUser = await findFirebaseUserByEmail(email);
    if (!firebaseUser) {
      return res.status(404).json({ msg: "No account found with this email." });
    }

    await createAndSendOtp(email, firebaseUser, true);

    return res.json({
      msg: "A new verification code has been sent to your email.",
      expiresInMinutes: Number(process.env.OTP_EXPIRY_MINUTES) || 5,
    });
  } catch (err) {
    console.error("[resendOtp]", err);
    return res.status(err.status || 500).json({
      msg: err.message || "Failed to resend verification code",
    });
  }
};

/** POST /api/auth/forgot-password/verify-otp */
exports.verifyOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || "").trim();

    if (!email || !otp) {
      return res.status(400).json({ msg: "Email and OTP are required" });
    }
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ msg: "OTP must be a 6-digit code" });
    }

    const record = await otpStore.getOtpRecord(email);
    if (!record) {
      return res.status(400).json({
        msg: "No verification code found. Please request a new one.",
      });
    }

    if (isExpired(record)) {
      await otpStore.deleteOtpRecord(email);
      return res.status(400).json({
        msg: "Verification code has expired. Please request a new one.",
      });
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await otpStore.deleteOtpRecord(email);
      return res.status(429).json({
        msg: "Too many failed attempts. Please request a new code.",
      });
    }

    const valid = await verifyOtpHash(otp, record.otpHash);
    if (!valid) {
      const nextAttempts = (record.attempts || 0) + 1;
      await otpStore.incrementAttempts(email, nextAttempts);
      const remaining = MAX_ATTEMPTS - nextAttempts;
      return res.status(400).json({
        msg:
          remaining > 0
            ? `Invalid code. ${remaining} attempt(s) remaining.`
            : "Too many failed attempts. Please request a new code.",
      });
    }

    const resetToken = issueResetToken(email, record.firebaseUid);
    await otpStore.deleteOtpRecord(email);

    return res.json({
      msg: "Code verified. You can now set a new password.",
      resetToken,
    });
  } catch (err) {
    console.error("[verifyOtp]", err);
    return res.status(500).json({ msg: "Failed to verify code" });
  }
};

/** POST /api/auth/forgot-password/reset-password */
exports.resetPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const { email, uid } = req.resetUser;

    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        msg: "Password must be at least 6 characters",
      });
    }

    await getAuth().updateUser(uid, { password: String(newPassword) });

    // Best-effort confirmation email
    sendProfileEmail(email, { type: "password_changed" }).catch((e) =>
      console.warn("[resetPassword] confirm email skipped:", e.message)
    );

    return res.json({
      msg: "Password updated successfully. You can now sign in.",
      email,
    });
  } catch (err) {
    console.error("[resetPassword]", err);
    if (err.code === "auth/weak-password") {
      return res.status(400).json({ msg: "Password is too weak. Use at least 6 characters." });
    }
    return res.status(500).json({ msg: "Failed to reset password" });
  }
};

/** POST /api/auth/profile-notification — welcome / profile email updates */
exports.sendProfileNotification = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const name = String(req.body.name || "").trim();
    const type = String(req.body.type || "welcome").trim();

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ msg: "Valid email is required" });
    }

    await sendProfileEmail(email, { type, name });
    return res.json({ msg: "Notification email sent successfully." });
  } catch (err) {
    console.error("[sendProfileNotification]", err);
    return res.status(500).json({
      msg: err.message || "Failed to send profile email",
    });
  }
};

/** POST /api/auth/order-notification — order status emails to customer */
exports.sendOrderNotification = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const title = String(req.body.title || "").trim();
    const body = String(req.body.body || "").trim();
    const orderRef = String(req.body.orderRef || "").trim();
    const status = String(req.body.status || "").trim();

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ msg: "Valid email is required" });
    }
    if (!title || !body) {
      return res.status(400).json({ msg: "title and body are required" });
    }

    await sendOrderStatusEmail(email, { title, body, orderRef, status });
    return res.json({ msg: "Order notification email sent." });
  } catch (err) {
    console.error("[sendOrderNotification]", err);
    return res.status(500).json({
      msg: err.message || "Failed to send order email",
    });
  }
};
