import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { normaliseStatus } from "./orderStatus";

/** Admin / kitchen staff only — enforced in Firestore rules */
export const updateOrderStatus = async (orderId, newStatus, extra = {}) => {
  if (!orderId) throw new Error("Order ID required");
  const status = normaliseStatus(newStatus);
  const ref = doc(db, "orders", String(orderId));
  await updateDoc(ref, {
    status,
    deliveryStatus: status,
    statusUpdatedAt: serverTimestamp(),
    ...extra,
  });
};

/** Driver — location + accept/deliver only */
export const updateRiderLocation = async (orderId, location, extra = {}) => {
  if (!orderId || !location) return;
  const ref = doc(db, "orders", String(orderId));
  await updateDoc(ref, {
    riderLocation: {
      latitude: location.latitude,
      longitude: location.longitude,
      heading: location.heading ?? 0,
      updatedAt: Date.now(),
    },
    ...extra,
  });
};

export const acceptOrderAsRider = async (orderId, riderId, riderName, location, extra = {}) => {
  const ref = doc(db, "orders", String(orderId));
  await updateDoc(ref, {
    status: "out_for_delivery",
    deliveryStatus: "out_for_delivery",
    riderId,
    riderName,
    riderLocation: location
      ? {
          latitude: location.latitude,
          longitude: location.longitude,
          heading: location.heading ?? 0,
          updatedAt: Date.now(),
        }
      : null,
    acceptedAt: serverTimestamp(),
    ...extra,
  });
};

export const markOrderDelivered = async (orderId) => {
  await updateOrderStatus(orderId, "delivered", { deliveredAt: serverTimestamp() });
};
