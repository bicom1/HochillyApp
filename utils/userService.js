import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";

/**
 * Create or update user profile at users/{uid} (required path for security rules).
 */
export const saveUserProfile = async (uid, data) => {
  if (!uid) throw new Error("User ID required");

  const payload = {
    uid,
    email: data.email || "",
    fullName: data.fullName || data.name || "",
    name: data.fullName || data.name || "",
    phoneNumber: data.phoneNumber || "",
    role: data.role || "customer",
    profileImage: data.profileImage || "",
    deliveryAddress: data.deliveryAddress || "",
    authProvider: data.authProvider || "email",
    updatedAt: serverTimestamp(),
    ...(data.createdAt ? { createdAt: data.createdAt } : {}),
  };

  const ref = doc(db, "users", uid);
  const existing = await getDoc(ref);

  if (!existing.exists()) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(ref, payload, { merge: true });
  return payload;
};

export const getUserProfile = async (uid) => {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const ensureUserDocument = async (user, extra = {}) => {
  const uid = user?.uid;
  if (!uid) return null;

  const existing = await getUserProfile(uid);
  if (existing) return existing;

  await saveUserProfile(uid, {
    email: user.email || extra.email || "",
    fullName: user.displayName || extra.fullName || extra.name || "",
    phoneNumber: user.phoneNumber || extra.phoneNumber || "",
    role: extra.role || "customer",
    profileImage: user.photoURL || extra.profileImage || "",
    authProvider: extra.authProvider || "email",
  });

  return getUserProfile(uid);
};
