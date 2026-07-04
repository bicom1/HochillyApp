const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const OTP_LENGTH = 6;
const OTP_EXPIRY_MS = (Number(process.env.OTP_EXPIRY_MINUTES) || 5) * 60 * 1000;
const BCRYPT_ROUNDS = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 30 * 1000;

/** Cryptographically secure 6-digit OTP */
const generateOtp = () => {
  const num = crypto.randomInt(0, 10 ** OTP_LENGTH);
  return String(num).padStart(OTP_LENGTH, "0");
};

const hashOtp = async (otp) => bcrypt.hash(otp, BCRYPT_ROUNDS);

const verifyOtpHash = async (otp, hash) => bcrypt.compare(otp, hash);

const getExpiryDate = () => new Date(Date.now() + OTP_EXPIRY_MS);

const toMillis = (value) => {
  if (!value) return 0;
  if (typeof value.toDate === "function") return value.toDate().getTime();
  if (value instanceof Date) return value.getTime();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const isExpired = (doc) => !doc?.expiresAt || toMillis(doc.expiresAt) < Date.now();

const canResend = (doc) => {
  if (!doc?.lastSentAt) return true;
  return Date.now() - toMillis(doc.lastSentAt) >= RESEND_COOLDOWN_MS;
};

module.exports = {
  OTP_LENGTH,
  MAX_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
  getExpiryDate,
  isExpired,
  canResend,
  toMillis,
};
