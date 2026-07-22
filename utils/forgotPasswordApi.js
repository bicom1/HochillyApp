import axios from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Resolve backend URL for Expo Go / device testing.
 * - Physical phone: MUST use PC LAN IP in .env (EXPO_PUBLIC_BACKEND_URL) as http://
 * - Android emulator: 10.0.2.2 maps to host localhost
 * - iOS simulator: localhost works
 *
 * Local Node server is HTTP only — never use https:// for LAN IPs.
 */
export const getBackendUrl = () => {
  const fromExtra = Constants.expoConfig?.extra?.backendUrl;
  const fromEnv = process.env.EXPO_PUBLIC_BACKEND_URL;
  let configured = String(fromExtra || fromEnv || "")
    .trim()
    .replace(/\/$/, "");

  // Local backend is plain HTTP — fix accidental https://
  if (/^https:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.|localhost|127\.0\.0\.1)/i.test(configured)) {
    configured = configured.replace(/^https:/i, "http:");
  }

  if (configured) return configured;

  if (Platform.OS === "android") {
    return "http://10.0.2.2:5000";
  }

  return "http://localhost:5000";
};

const getClient = () => {
  const backendUrl = getBackendUrl();
  return {
    backendUrl,
    client: axios.create({
      baseURL: `${backendUrl}/api/auth`,
      timeout: 25000,
      headers: { "Content-Type": "application/json" },
    }),
  };
};

const handleError = (err, backendUrl) => {
  if (err.response?.data) throw err.response.data;
  if (err.request) {
    throw {
      msg: `Cannot reach server at ${backendUrl}. Keep backend running (cd backend && node server.js), use the same Wi‑Fi, and set EXPO_PUBLIC_BACKEND_URL=http://YOUR_PC_IP:5000 in .env (then reload Expo).`,
    };
  }
  throw { msg: err.message || "Something went wrong" };
};

/** Step 1 — verify email exists & send 6-digit OTP */
export const sendForgotPasswordOtp = async (email) => {
  const { client, backendUrl } = getClient();
  try {
    const res = await client.post("/forgot-password/send-otp", {
      email: email.trim().toLowerCase(),
    });
    return res.data;
  } catch (err) {
    handleError(err, backendUrl);
  }
};

/** Resend OTP */
export const resendForgotPasswordOtp = async (email) => {
  const { client, backendUrl } = getClient();
  try {
    const res = await client.post("/forgot-password/resend-otp", {
      email: email.trim().toLowerCase(),
    });
    return res.data;
  } catch (err) {
    handleError(err, backendUrl);
  }
};

/** Step 2 — verify OTP, returns JWT resetToken */
export const verifyForgotPasswordOtp = async (email, otp) => {
  const { client, backendUrl } = getClient();
  try {
    const res = await client.post("/forgot-password/verify-otp", {
      email: email.trim().toLowerCase(),
      otp: String(otp).trim(),
    });
    return res.data;
  } catch (err) {
    handleError(err, backendUrl);
  }
};

/** Step 3 — reset password using JWT from OTP verification */
export const resetPasswordWithToken = async (resetToken, newPassword) => {
  const { client, backendUrl } = getClient();
  try {
    const res = await client.post(
      "/forgot-password/reset-password",
      { newPassword },
      { headers: { Authorization: `Bearer ${resetToken}` } }
    );
    return res.data;
  } catch (err) {
    handleError(err, backendUrl);
  }
};

export const mapForgotPasswordError = (error) =>
  error?.msg || error?.message || "Something went wrong. Please try again.";

/** Profile-related email notifications (welcome, updates, opt-in) */
export const sendProfileNotification = async ({
  email,
  name = "",
  type = "welcome",
}) => {
  const { client } = getClient();
  try {
    const res = await client.post("/profile-notification", {
      email: String(email || "").trim().toLowerCase(),
      name,
      type,
    });
    return res.data;
  } catch (err) {
    console.warn("[profile-notification]", err?.response?.data || err?.message || err);
    return null;
  }
};

/** Order status email (when user has email updates enabled) */
export const sendOrderNotificationEmail = async ({
  email,
  title,
  body,
  orderRef = "",
  status = "",
}) => {
  const { client } = getClient();
  try {
    if (!email || !title || !body) return null;
    const res = await client.post("/order-notification", {
      email: String(email).trim().toLowerCase(),
      title,
      body,
      orderRef,
      status,
    });
    return res.data;
  } catch (err) {
    console.warn("[order-notification]", err?.response?.data || err?.message || err);
    return null;
  }
};

export const OTP_EXPIRY_MINUTES = 5;
export const RESEND_COOLDOWN_SECONDS = 60;
