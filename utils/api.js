import axios from "axios";
import Constants from "expo-constants";

const backendUrl =
  Constants.expoConfig?.extra?.backendUrl ||
  process.env.EXPO_PUBLIC_BACKEND_URL ||
  "http://localhost:5000";

const BASE_URL = `${String(backendUrl).replace(/\/$/, "")}/api`;

axios.defaults.timeout = 20000;

export { BASE_URL };

/** @deprecated Use forgotPasswordApi.js instead */
export const forgotPassword = async (email) => {
  const res = await axios.post(`${BASE_URL}/auth/forgot-password/send-otp`, {
    email: email.trim().toLowerCase(),
  });
  return res.data;
};

/** @deprecated Use forgotPasswordApi.js instead */
export const resetPassword = async (token, newPassword) => {
  const res = await axios.post(
    `${BASE_URL}/auth/forgot-password/reset-password`,
    { newPassword },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
};
