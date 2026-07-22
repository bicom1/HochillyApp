import React, { useEffect, useRef } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth, db } from "../config/firebaseConfig";
import { normaliseStatus } from "../utils/orderStatus";
import { initNotifications, notifyLocal } from "../utils/notifications";
import { showToast } from "../utils/toastBridge";
import {
  getOrderStatusNotification,
  getRiderNearbyNotification,
} from "../utils/orderNotifications";
import { haversineKm } from "../utils/routingService";
import { getOrderDeliveryLocation } from "../utils/orderHelpers";
import { sendOrderNotificationEmail } from "../utils/forgotPasswordApi";

/**
 * Watches the signed-in customer's orders and sends local notifications
 * (+ optional email via Resend backend) when status changes.
 */
export function OrderNotificationProvider({ children }) {
  const statusRef = useRef({});
  const riderNearRef = useRef({});
  const seededRef = useRef(false);

  useEffect(() => {
    initNotifications();

    let ordersUnsub = null;

    const maybeEmailOrderUpdate = async (order, msg, status) => {
      try {
        const emailOn = (await AsyncStorage.getItem("emailUpdates")) !== "false";
        if (!emailOn) return;
        const email =
          order?.userEmail ||
          order?.customerEmail ||
          (await AsyncStorage.getItem("userEmail"));
        if (!email || email === "guest") return;

        const orderRef = order?.orderNumber
          ? String(order.orderNumber)
          : order?.id
            ? `#${String(order.id).slice(-6).toUpperCase()}`
            : "";

        sendOrderNotificationEmail({
          email,
          title: msg.title,
          body: msg.body,
          orderRef,
          status,
        });
      } catch (e) {
        console.warn("[OrderNotifications] email skipped:", e?.message || e);
      }
    };

    const authUnsub = onAuthStateChanged(auth, async (user) => {
      if (ordersUnsub) {
        ordersUnsub();
        ordersUnsub = null;
      }
      statusRef.current = {};
      riderNearRef.current = {};
      seededRef.current = false;

      const userId =
        user?.uid || (await AsyncStorage.getItem("userId"));
      if (!userId || userId === "guest") return;

      const q = query(
        collection(db, "orders"),
        where("userId", "==", userId)
      );

      ordersUnsub = onSnapshot(
        q,
        (snap) => {
          snap.forEach((docSnap) => {
            const order = { id: docSnap.id, ...docSnap.data() };
            const norm = normaliseStatus(order.status);
            const prev = statusRef.current[order.id];

            if (prev !== undefined && prev !== norm) {
              const msg = getOrderStatusNotification(order, norm);
              if (msg) {
                notifyLocal(msg.title, msg.body, {
                  orderId: order.id,
                  status: norm,
                  type: "order_status",
                });
                showToast(`${msg.title}. ${msg.body}`, msg.toastType || "info");
                maybeEmailOrderUpdate(order, msg, norm);
              }
            }

            statusRef.current[order.id] = norm;

            if (norm === "out_for_delivery" && order.riderLocation) {
              const dest = getOrderDeliveryLocation(order);
              if (dest && !riderNearRef.current[order.id]) {
                const km = haversineKm(order.riderLocation, dest);
                if (km != null && km <= 0.5) {
                  riderNearRef.current[order.id] = true;
                  const near = getRiderNearbyNotification(order);
                  notifyLocal(near.title, near.body, {
                    orderId: order.id,
                    type: "rider_near",
                  });
                  showToast(`${near.title}. ${near.body}`, near.toastType || "success");
                  maybeEmailOrderUpdate(order, near, "rider_near");
                }
              }
            }
          });

          seededRef.current = true;
        },
        (err) => console.warn("[OrderNotifications]", err.message)
      );
    });

    return () => {
      authUnsub();
      if (ordersUnsub) ordersUnsub();
    };
  }, []);

  return children;
}
