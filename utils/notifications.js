import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let initialized = false;

export async function initNotifications() {
  if (initialized) return true;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let final = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      final = status;
    }
    if (final !== "granted") return false;
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("orders", {
        name: "Orders",
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    initialized = true;
    return true;
  } catch (e) {
    console.warn("initNotifications", e);
    return false;
  }
}

export async function notifyLocal(title, body, data = {}) {
  try {
    await initNotifications();
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: true },
      trigger: null,
    });
  } catch (e) {
    console.warn("notifyLocal", e);
  }
}

export async function notifyNewOrder(order) {
  await notifyLocal(
    "New order",
    `Order #${String(order.id).slice(-6)} — Rs ${order.totalAmount ?? "—"}`,
    { orderId: order.id, type: "new_order" }
  );
}

export async function notifyOrderStatus(orderId, status) {
  await notifyLocal("Order update", `Status: ${status}`, { orderId, status });
}
