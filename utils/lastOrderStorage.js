import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "lastPlacedOrder";

export const saveLastPlacedOrder = async (order) => {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(order));
  } catch (e) {
    console.log("saveLastPlacedOrder:", e.message);
  }
};

export const loadLastPlacedOrder = async () => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearLastPlacedOrder = async () => {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch (e) {
    console.log("clearLastPlacedOrder:", e.message);
  }
};
