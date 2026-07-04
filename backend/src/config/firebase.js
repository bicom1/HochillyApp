const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

/** Same project as app config/firebaseConfig.js */
const DEFAULT_PROJECT_ID = "hochilly-5e029";

const readJsonFile = (filePath) => {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) return null;
  return JSON.parse(fs.readFileSync(resolved, "utf8"));
};

/** Auto-find service account JSON in backend/ */
const findServiceAccount = () => {
  const backendDir = path.join(__dirname, "..", "..");
  const candidates = [
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
    path.join(backendDir, "firebase-service-account.json"),
    path.join(backendDir, "serviceAccountKey.json"),
  ].filter(Boolean);

  for (const candidate of candidates) {
    const data = readJsonFile(candidate);
    if (data?.private_key && data?.client_email) return data;
  }

  try {
    const files = fs.readdirSync(backendDir);
    const adminSdk = files.find(
      (f) => f.endsWith(".json") && f.includes("firebase-adminsdk")
    );
    if (adminSdk) {
      const data = readJsonFile(path.join(backendDir, adminSdk));
      if (data?.private_key) return data;
    }
  } catch {
    /* ignore */
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
};

const ensureFirebase = () => {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  const serviceAccount = findServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      "Firebase Admin not configured. Place firebase-service-account.json in the backend folder."
    );
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  console.log(
    `Firebase Admin ready — project: ${admin.app().options.projectId || DEFAULT_PROJECT_ID}`
  );
  return admin.app();
};

const getAuth = () => {
  ensureFirebase();
  return admin.auth();
};

const getFirestore = () => {
  ensureFirebase();
  return admin.firestore();
};

module.exports = { initFirebase: ensureFirebase, getAuth, getFirestore, ensureFirebase };
