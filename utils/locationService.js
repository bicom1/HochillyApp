import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const syncLocationsToDatabase = async (locations, orderType, selectedRegion) => {
  const userId = auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
  if (!userId || userId === "guest") return;

  try {
    await setDoc(
      doc(db, "userLocations", userId),
      {
        delivery: locations.delivery,
        office: locations.office,
        orderType,
        selectedRegion: selectedRegion || "islamabad",
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (e) {
    console.log("Location sync:", e.message);
  }
};

export const loadLocationsFromDatabase = async () => {
  const userId = auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
  if (!userId || userId === "guest") return null;

  try {
    const snap = await getDoc(doc(db, "userLocations", userId));
    return snap.exists() ? snap.data() : null;
  } catch {
    return null;
  }
};
