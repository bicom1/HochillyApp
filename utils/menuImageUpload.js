import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../config/firebaseConfig";

/** Upload a picked image URI to Firebase Storage; returns public download URL */
export const uploadMenuImageFromUri = async (uri) => {
  if (!uri) throw new Error("No image selected");
  const response = await fetch(uri);
  const blob = await response.blob();
  const path = `menu/${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, blob);
  return getDownloadURL(storageRef);
};
