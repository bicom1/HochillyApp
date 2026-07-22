/**
 * Phone helpers — accept international formats with country codes.
 * Examples: +92 300 1234567, 03001234567, 0092-300-1234567, +1 (555) 123-4567
 */

/** Strip everything except digits and leading + */
export const sanitizePhoneInput = (value) => {
  if (!value) return "";
  let s = String(value).trim();
  s = s.replace(/[^\d+]/g, "");
  // Keep only the first +
  if (s.includes("+")) {
    s = `+${s.replace(/\+/g, "")}`;
  }
  return s;
};

/** Digits only (no +) for length checks */
export const phoneDigitsOnly = (value) =>
  String(value || "").replace(/\D/g, "");

/**
 * Valid if:
 * - 10–15 digits total (E.164 max is 15), OR
 * - starts with + and has 8–15 digits after country code
 */
export const isValidPhoneNumber = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return false;

  // Allow spaces, dashes, parentheses in the original string
  const cleaned = sanitizePhoneInput(raw);
  const digits = phoneDigitsOnly(cleaned);

  if (digits.length < 10 || digits.length > 15) return false;

  // Must be mostly phone-like (optional +, then digits)
  return /^\+?\d{10,15}$/.test(cleaned);
};

/**
 * Normalize for storage:
 * - Pakistani local 03xxxxxxxxx → +923xxxxxxxxx
 * - 0092… → +92…
 * - Keep other +country numbers as-is
 */
export const normalizePhoneNumber = (value) => {
  const cleaned = sanitizePhoneInput(value);
  if (!cleaned) return "";

  let digits = phoneDigitsOnly(cleaned);

  // 00 prefix international
  if (digits.startsWith("00") && digits.length > 10) {
    digits = digits.slice(2);
    return `+${digits}`;
  }

  // Pakistan mobile starting with 0 (11 digits: 03xx…)
  if (digits.startsWith("03") && digits.length === 11) {
    return `+92${digits.slice(1)}`;
  }

  // Pakistan without leading 0 (10 digits starting with 3)
  if (digits.startsWith("3") && digits.length === 10 && !cleaned.startsWith("+")) {
    return `+92${digits}`;
  }

  if (cleaned.startsWith("+")) {
    return `+${digits}`;
  }

  return digits;
};

export const phoneValidationMessage =
  "Enter a valid phone number with country code (e.g. +92 300 1234567)";
