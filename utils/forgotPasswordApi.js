import axios from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Resolve backend URL for Expo Go / device testing.
 * - Physical phone: MUST use PC LAN IP in .env (EXPO_PUBLIC_BACKEND_URL)
 * - Android emulator: 10.0.2.2 maps to host localhost
 * - iOS simulator: localhost works
 */
export const getBackendUrl = () => {
  const fromExtra = Constants.expoConfig?.extra?.backendUrl;
  const fromEnv = process.env.EXPO_PUBLIC_BACKEND_URL;
  const configured = String(fromExtra || fromEnv || "").trim().replace(/\/$/, "");

  if (configured) return configured;

  if (Platform.OS === "android") {
    return "http://10.0.2.2:5000";
  }

  return "http://localhost:5000";
};

const backendUrl = getBackendUrl();

const client = axios.create({
  baseURL: `${backendUrl}/api/auth`,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

const handleError = (err) => {
  if (err.response?.data) throw err.response.data;
  if (err.request) {
    throw {
      msg: `Cannot reach server at ${backendUrl}. Keep backend running (node server.js), use same Wi‑Fi, and set EXPO_PUBLIC_BACKEND_URL in .env to your PC IP.`,
    };
  }
  throw { msg: err.message || "Something went wrong" };
};

/** Step 1 — verify email exists & send 6-digit OTP */
export const sendForgotPasswordOtp = async (email) => {
  try {
    const res = await client.post("/forgot-password/send-otp", {
      email: email.trim().toLowerCase(),
    });
    return res.data;
  } catch (err) {
    handleError(err);
  }
};

/** Resend OTP */
export const resendForgotPasswordOtp = async (email) => {
  try {
    const res = await client.post("/forgot-password/resend-otp", {
      email: email.trim().toLowerCase(),
    });
    return res.data;
  } catch (err) {
    handleError(err);
  }
};

/** Step 2 — verify OTP, returns JWT resetToken */
export const verifyForgotPasswordOtp = async (email, otp) => {
  try {
    const res = await client.post("/forgot-password/verify-otp", {
      email: email.trim().toLowerCase(),
      otp: String(otp).trim(),
    });
    return res.data;
  } catch (err) {
    handleError(err);
  }
};

/** Step 3 — reset password using JWT from OTP verification */
export const resetPasswordWithToken = async (resetToken, newPassword) => {
  try {
    const res = await client.post(
      "/forgot-password/reset-password",
      { newPassword },
      { headers: { Authorization: `Bearer ${resetToken}` } }
    );
    return res.data;
  } catch (err) {
    handleError(err);
  }
};

export const mapForgotPasswordError = (error) =>
  error?.msg || error?.message || "Something went wrong. Please try again.";

export const OTP_EXPIRY_MINUTES = 5;
export const RESEND_COOLDOWN_SECONDS = 60;
