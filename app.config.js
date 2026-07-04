/* eslint-env node */
try {
  require("dotenv").config({ path: require("path").join(__dirname, ".env") });
} catch {
  /* dotenv optional at runtime */
}

const appJson = require("./app.json");

const backendUrl = String(process.env.EXPO_PUBLIC_BACKEND_URL || "").trim();

module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      ...(appJson.expo.extra || {}),
      backendUrl,
      eas: {
        projectId: "f4469b4a-67db-4854-9a82-046e4a3cef66",
      },
      wcBaseUrl:
        process.env.EXPO_PUBLIC_WC_BASE_URL ||
        "https://houseofchilli.pk/wp-json/wc/v3",
      wcConsumerKey:
        process.env.EXPO_PUBLIC_WC_CONSUMER_KEY ||
        "ck_db61754ce6ba83e42f25533e62232aa124e601e2",
      wcConsumerSecret:
        process.env.EXPO_PUBLIC_WC_CONSUMER_SECRET ||
        "cs_a1160e62126f86b844875ce9dc8e7aa8014f6840",
    },
  },
};
