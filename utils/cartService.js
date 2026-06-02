import { doc, setDoc, getDoc, deleteDoc } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeCartItem } from "./cartHelpers";

const parseStoredItems = (items) =>
  Array.isArray(items) ? items.map(normalizeCartItem) : [];

export const loadCartFromDatabase = async () => {
  const userId = auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
  if (!userId || userId === "guest") return null;
  try {
    const snap = await getDoc(doc(db, "userCarts", userId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ...data,
      items: parseStoredItems(data.items),
    };
  } catch {
    return null;
  }
};

export const syncCartToDatabase = async (cart, restaurantId) => {
  const userId = auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
  if (!userId || userId === "guest") return;

  const items = cart.map(normalizeCartItem);

  try {
    await setDoc(
      doc(db, "userCarts", userId),
      {
        items,
        restaurantId: restaurantId || null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (e) {
    console.log("Cart sync:", e.message);
  }
};

export const clearCartFromDatabase = async () => {
  const userId = auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
  if (!userId || userId === "guest") return;

  try {
    await deleteDoc(doc(db, "userCarts", userId));
  } catch {
    try {
      await setDoc(doc(db, "userCarts", userId), {
        items: [],
        restaurantId: null,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.log("Clear cart DB:", e.message);
    }
  }
};
