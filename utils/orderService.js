import AsyncStorage from "@react-native-async-storage/async-storage";
import { addDoc, collection, doc, setDoc } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";

const LOCAL_ORDERS_KEY = "localOrders";

export const saveLocalOrder = async (order) => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_ORDERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(order);
    await AsyncStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(list.slice(0, 50)));
  } catch (e) {
    console.error("Local order save failed:", e);
  }
};

export const getLocalOrders = async () => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

/**
 * Place order in Firestore; falls back to local storage if permissions/network fail.
 */
export const placeOrder = async (orderData) => {
  const currentUser = auth.currentUser;
  const userId =
    currentUser?.uid || (await AsyncStorage.getItem("userId")) || "guest";
  const email =
    currentUser?.email ||
    (await AsyncStorage.getItem("userEmail")) ||
    orderData.email ||
    "guest@houseofchilly.com";

  const payload = {
    ...orderData,
    deliveryLocation:
      orderData.deliveryLocation ||
      (orderData.latitude != null && orderData.longitude != null
        ? { latitude: orderData.latitude, longitude: orderData.longitude }
        : null),
    deliveryAddress:
      orderData.deliveryAddress || orderData.address || null,
    userId,
    email,
    createdAt: orderData.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    const docRef = await addDoc(collection(db, "orders"), payload);
    const orderWithId = { ...payload, id: docRef.id };

    if (userId && userId !== "guest") {
      try {
        await setDoc(doc(db, "users", userId, "orders", docRef.id), {
          ...orderWithId,
          orderId: docRef.id,
        });
      } catch (mirrorErr) {
        console.log("User orders mirror:", mirrorErr);
      }
    }

    await saveLocalOrder(orderWithId);
    return { success: true, order: orderWithId, storedLocally: false };
  } catch (firestoreError) {
    console.log("Firestore order error, saving locally:", firestoreError);

    const localId = `local_${Date.now()}`;
    const localOrder = {
      ...payload,
      id: localId,
      pendingSync: true,
    };
    await saveLocalOrder(localOrder);

    return {
      success: true,
      order: localOrder,
      storedLocally: true,
      firestoreError,
    };
  }
};

export const fetchUserOrders = async () => {
  const { getDocs, query, where, collection: col } = await import(
    "firebase/firestore"
  );

  const userId = auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
  const userEmail =
    auth.currentUser?.email || (await AsyncStorage.getItem("userEmail"));

  const localOrders = await getLocalOrders();
  let remoteOrders = [];

  try {
    let ordersQuery;
    if (userId && userId !== "guest") {
      ordersQuery = query(col(db, "orders"), where("userId", "==", userId));
    } else if (userEmail) {
      ordersQuery = query(col(db, "orders"), where("email", "==", userEmail));
    }

    if (ordersQuery) {
      const snapshot = await getDocs(ordersQuery);
      snapshot.forEach((d) => {
        remoteOrders.push({ id: d.id, ...d.data() });
      });
    }
  } catch (e) {
    console.log("Fetch remote orders error:", e);
  }

  const merged = [...remoteOrders];
  localOrders.forEach((local) => {
    if (!merged.some((r) => r.id === local.id || r.orderNumber === local.orderNumber)) {
      merged.push(local);
    }
  });

  const isOwnOrder = (order) => {
    if (userId && userId !== "guest") {
      return order.userId === userId;
    }
    if (userEmail) {
      return (
        order.email === userEmail ||
        order.userEmail === userEmail
      );
    }
    return false;
  };

  const ownOrders = merged.filter(isOwnOrder);
  ownOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return ownOrders;
};

/** All orders — admin only (Firestore rules) */
export const fetchAllOrders = async () => {
  const { getDocs, query, orderBy, collection: col } = await import("firebase/firestore");
  try {
    const q = query(col(db, "orders"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    const list = [];
    snapshot.forEach((d) => list.push({ id: d.id, ...d.data() }));
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  } catch (e) {
    console.error("fetchAllOrders:", e);
    return [];
  }
};
