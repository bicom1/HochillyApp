import AsyncStorage from "@react-native-async-storage/async-storage";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../config/firebaseConfig";

const SESSION_KEYS = [
  "userEmail",
  "userId",
  "userName",
  "userPhone",
  "userProfileImage",
  "userRole",
];

export const normalizeEmail = (email) => email?.trim().toLowerCase() || "";

/** Keep AsyncStorage in sync with Firebase Auth (source of truth). */
export function subscribeAuthSession(onChange) {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      const email = normalizeEmail(user.email);
      if (email) await AsyncStorage.setItem("userEmail", email);
      if (user.uid) await AsyncStorage.setItem("userId", user.uid);
      if (user.displayName) await AsyncStorage.setItem("userName", user.displayName);
      await AsyncStorage.removeItem("isGuest");
      onChange(user);
      return;
    }

    const isGuest = (await AsyncStorage.getItem("isGuest")) === "true";
    if (!isGuest) {
      await AsyncStorage.multiRemove(SESSION_KEYS);
    }
    onChange(null);
  });
}

export async function clearSessionForGuest() {
  await signOutIfNeeded();
  await AsyncStorage.multiRemove(SESSION_KEYS);
  await AsyncStorage.setItem("isGuest", "true");
}

async function signOutIfNeeded() {
  if (auth.currentUser) {
    const { signOut } = await import("firebase/auth");
    await signOut(auth);
  }
}
