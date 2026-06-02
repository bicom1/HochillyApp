import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { Platform } from "react-native";

/** House of Chilly — Firebase project: hochilly-5e029 */
const firebaseConfig = {
  apiKey: "AIzaSyB8bEhzlBAr-ETr3mCZWxOHwkDiFv3W1N0",
  authDomain: "hochilly-5e029.firebaseapp.com",
  projectId: "hochilly-5e029",
  storageBucket: "hochilly-5e029.appspot.com",
  messagingSenderId: "2460181149",
  appId: "1:2460181149:web:d13fdc2f1eb3cbed1f2a74",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

function createAuth(appInstance) {
  if (Platform.OS === "web") {
    return getAuth(appInstance);
  }
  try {
    return initializeAuth(appInstance, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    });
  } catch (e) {
    if (e?.code === "auth/already-initialized") {
      return getAuth(appInstance);
    }
    throw e;
  }
}

const db = getFirestore(app);
const auth = createAuth(app);
const storage = getStorage(app);

/** Upload sample menu items to Firestore `menu` collection */
export const uploadMenuItems = async (items) => {
  const { collection, addDoc } = await import("firebase/firestore");

  let successCount = 0;
  let errorCount = 0;

  for (const item of items) {
    try {
      await addDoc(collection(db, "menu"), {
        ...item,
        createdAt: new Date().toISOString(),
      });
      successCount++;
    } catch (error) {
      console.error(`Error adding ${item.name}:`, error);
      errorCount++;
    }
  }

  return { successCount, errorCount };
};

export { auth, db, storage, firebaseConfig };
export default app;
