import { normaliseStatus } from "./orderStatus";

/** Customer-facing copy for each order status (toast + push) */
export function getOrderStatusNotification(order, status) {
  const norm = normaliseStatus(status);
  const rider = order?.riderName?.trim() || "Your rider";
  const orderRef = order?.orderNumber
    ? order.orderNumber
    : order?.id
      ? `#${String(order.id).slice(-6).toUpperCase()}`
      : "your order";

  const messages = {
    pending: {
      title: "Order placed",
      body: `We received ${orderRef}. The restaurant will confirm shortly.`,
      toastType: "info",
    },
    confirmed: {
      title: "Order confirmed",
      body: "House of Chilli accepted your order. The kitchen is getting started.",
      toastType: "success",
    },
    preparing: {
      title: "Being prepared",
      body: "Your food is being cooked fresh. We'll notify you when it's ready.",
      toastType: "info",
    },
    ready: {
      title: "Order ready",
      body: "Your order is packed. A rider will pick it up soon.",
      toastType: "info",
    },
    out_for_delivery: {
      title: "Your rider is on the way!",
      body: `${rider} picked up ${orderRef}. Open My Orders to track your delivery live.`,
      toastType: "success",
    },
    delivered: {
      title: "Delivered!",
      body: `${orderRef} has been delivered. Enjoy your meal!`,
      toastType: "success",
    },
    cancelled: {
      title: "Order cancelled",
      body: `${orderRef} was cancelled. Contact us if you need help.`,
      toastType: "error",
    },
  };

  return messages[norm] || null;
}

export function getRiderNearbyNotification(order) {
  const orderRef = order?.orderNumber || "your order";
  return {
    title: "Rider nearby",
    body: `Your delivery for ${orderRef} is almost at your door. Get ready!`,
    toastType: "success",
  };
}
