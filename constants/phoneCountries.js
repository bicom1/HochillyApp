/** Common countries for phone picker — flag emoji + dial code */
export const PHONE_COUNTRIES = [
  { code: "PK", name: "Pakistan", dial: "92", flag: "🇵🇰" },
  { code: "AE", name: "United Arab Emirates", dial: "971", flag: "🇦🇪" },
  { code: "SA", name: "Saudi Arabia", dial: "966", flag: "🇸🇦" },
  { code: "GB", name: "United Kingdom", dial: "44", flag: "🇬🇧" },
  { code: "US", name: "United States", dial: "1", flag: "🇺🇸" },
  { code: "CA", name: "Canada", dial: "1", flag: "🇨🇦" },
  { code: "IN", name: "India", dial: "91", flag: "🇮🇳" },
  { code: "BD", name: "Bangladesh", dial: "880", flag: "🇧🇩" },
  { code: "AF", name: "Afghanistan", dial: "93", flag: "🇦🇫" },
  { code: "TR", name: "Turkey", dial: "90", flag: "🇹🇷" },
  { code: "QA", name: "Qatar", dial: "974", flag: "🇶🇦" },
  { code: "KW", name: "Kuwait", dial: "965", flag: "🇰🇼" },
  { code: "OM", name: "Oman", dial: "968", flag: "🇴🇲" },
  { code: "BH", name: "Bahrain", dial: "973", flag: "🇧🇭" },
  { code: "MY", name: "Malaysia", dial: "60", flag: "🇲🇾" },
  { code: "SG", name: "Singapore", dial: "65", flag: "🇸🇬" },
  { code: "AU", name: "Australia", dial: "61", flag: "🇦🇺" },
  { code: "DE", name: "Germany", dial: "49", flag: "🇩🇪" },
  { code: "FR", name: "France", dial: "33", flag: "🇫🇷" },
  { code: "IT", name: "Italy", dial: "39", flag: "🇮🇹" },
  { code: "ES", name: "Spain", dial: "34", flag: "🇪🇸" },
  { code: "NL", name: "Netherlands", dial: "31", flag: "🇳🇱" },
  { code: "CN", name: "China", dial: "86", flag: "🇨🇳" },
  { code: "JP", name: "Japan", dial: "81", flag: "🇯🇵" },
  { code: "KR", name: "South Korea", dial: "82", flag: "🇰🇷" },
  { code: "EG", name: "Egypt", dial: "20", flag: "🇪🇬" },
  { code: "NG", name: "Nigeria", dial: "234", flag: "🇳🇬" },
  { code: "ZA", name: "South Africa", dial: "27", flag: "🇿🇦" },
  { code: "BR", name: "Brazil", dial: "55", flag: "🇧🇷" },
  { code: "MX", name: "Mexico", dial: "52", flag: "🇲🇽" },
];

export const DEFAULT_PHONE_COUNTRY =
  PHONE_COUNTRIES.find((c) => c.code === "PK") || PHONE_COUNTRIES[0];

export const findCountryByDial = (dial) =>
  PHONE_COUNTRIES.find((c) => c.dial === String(dial).replace(/\D/g, "")) ||
  DEFAULT_PHONE_COUNTRY;

/**
 * Split a stored E.164-ish number into country + national number
 */
export const splitPhoneNumber = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) {
    return { country: DEFAULT_PHONE_COUNTRY, national: "" };
  }

  // Try longest dial codes first
  const sorted = [...PHONE_COUNTRIES].sort(
    (a, b) => b.dial.length - a.dial.length
  );

  for (const country of sorted) {
    if (digits.startsWith(country.dial) && digits.length > country.dial.length) {
      return {
        country,
        national: digits.slice(country.dial.length),
      };
    }
  }

  // Local PK mobile 03xx…
  if (digits.startsWith("03") && digits.length === 11) {
    return { country: DEFAULT_PHONE_COUNTRY, national: digits.slice(1) };
  }

  return { country: DEFAULT_PHONE_COUNTRY, national: digits };
};

export const combinePhoneNumber = (country, national) => {
  const n = String(national || "").replace(/\D/g, "");
  if (!n) return "";
  const dial = country?.dial || DEFAULT_PHONE_COUNTRY.dial;
  return `+${dial}${n}`;
};
