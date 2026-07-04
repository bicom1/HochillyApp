const { getFirestore } = require("../config/firebase");

const COLLECTION = "passwordOtps";

/** Firestore doc id from email (safe for document paths) */
const otpDocId = (email) =>
  String(email)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._-]/g, "_");

const col = () => getFirestore().collection(COLLECTION);

const getOtpRecord = async (email) => {
  const snap = await col().doc(otpDocId(email)).get();
  if (!snap.exists) return null;
  return { id: snap.id, ...snap.data() };
};

const saveOtpRecord = async (email, data) => {
  const ref = col().doc(otpDocId(email));
  await ref.set(
    {
      email: email.trim().toLowerCase(),
      ...data,
      updatedAt: new Date(),
    },
    { merge: true }
  );
};

const deleteOtpRecord = async (email) => {
  await col().doc(otpDocId(email)).delete();
};

const incrementAttempts = async (email, attempts) => {
  await col().doc(otpDocId(email)).update({ attempts });
};

module.exports = {
  getOtpRecord,
  saveOtpRecord,
  deleteOtpRecord,
  incrementAttempts,
};
