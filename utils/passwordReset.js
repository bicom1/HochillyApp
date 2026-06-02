import {
  ActionCodeOperation,
  confirmPasswordReset,
  parseActionCodeURL,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
} from "firebase/auth";
import { auth, firebaseConfig } from "../config/firebaseConfig";

/** Whitelisted continue URL (Firebase Console → Auth → Authorized domains). */
export const PASSWORD_RESET_CONTINUE_URL = `https://${firebaseConfig.authDomain}`;

export const PASSWORD_RESET_SENDER_HINT = `noreply@${firebaseConfig.authDomain}`;

export const RESEND_COOLDOWN_SECONDS = 90;

export const getPasswordResetActionCodeSettings = () => ({
  url: PASSWORD_RESET_CONTINUE_URL,
  handleCodeInApp: true,
  iOS: {
    bundleId: "com.muhammadmaazkhan.houseofchilly",
  },
  android: {
    packageName: "com.houseofchilly.app",
    installApp: true,
    minimumVersion: "1",
  },
});

/**
 * Send Firebase password reset email (opens app when possible via handleCodeInApp).
 */
export const sendPasswordResetLink = async (email) => {
  const trimmed = email?.trim().toLowerCase();
  if (!trimmed) {
    throw { msg: "Please enter your email" };
  }

  await sendPasswordResetEmail(auth, trimmed, getPasswordResetActionCodeSettings());
  return {
    msg: "Reset link sent! Open the email and tap the link — it should open House of Chilly.",
  };
};

export const verifyResetCode = async (oobCode) => {
  if (!oobCode?.trim()) {
    throw { code: "auth/invalid-action-code" };
  }
  return verifyPasswordResetCode(auth, oobCode.trim());
};

export const completePasswordReset = async (oobCode, newPassword) => {
  if (!oobCode?.trim()) {
    throw { code: "auth/invalid-action-code" };
  }
  await confirmPasswordReset(auth, oobCode.trim(), newPassword);
  return { msg: "Password updated. You can sign in with your new password." };
};

/**
 * Extract reset code from Firebase email link or app deep link.
 */
export const parsePasswordResetUrl = (url) => {
  if (!url || typeof url !== "string") return null;

  try {
    const parsed = parseActionCodeURL(url);
    if (parsed?.operation === ActionCodeOperation.PASSWORD_RESET && parsed.code) {
      return { oobCode: parsed.code };
    }
  } catch {
    // Fall through to manual query parsing
  }

  try {
    const normalized = url.includes("://") ? url : `https://${url}`;
    const { searchParams } = new URL(normalized);
    const mode = searchParams.get("mode");
    const oobCode = searchParams.get("oobCode");
    if (mode === "resetPassword" && oobCode) {
      return { oobCode };
    }
  } catch {
    return null;
  }

  return null;
};

export const mapPasswordResetError = (error) => {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-not-found":
      return "No account found with this email. Sign up first.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/expired-action-code":
      return "This reset link has expired. Request a new one from Forgot Password.";
    case "auth/invalid-action-code":
      return "This reset link is invalid or already used. Request a new one.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";
    default:
      return error?.msg || error?.message || "Could not complete password reset. Try again.";
  }
};
