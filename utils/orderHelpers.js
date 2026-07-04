import { getImage } from "./imageMap";

export const ORDER_STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready for pickup",
  out_for_delivery: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const formatOrderDate = (createdAt) => {
  if (!createdAt) return "—";
  let date;
  if (createdAt?.toDate) date = createdAt.toDate();
  else if (createdAt?.seconds) date = new Date(createdAt.seconds * 1000);
  else date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const getOrderItemImage = (item) => {
  if (!item) return null;
  const raw =
    item.imageUrl ||
    item.imageAsset ||
    (typeof item.image === "string" ? item.image : null);
  if (!raw) return null;
  const resolved = getImage(raw);
  if (resolved) return resolved;
  if (typeof raw === "string" && (raw.startsWith("http://") || raw.startsWith("https://"))) {
    return { uri: raw };
  }
  return null;
};

export const getOrderDeliveryAddress = (order) =>
  order?.deliveryAddress || order?.address || "Address not set";

/** Normalise customer pin from order (supports legacy latitude/longitude fields). */
export const getOrderDeliveryLocation = (order) => {
  if (!order) return null;
  if (order.deliveryLocation?.latitude != null && order.deliveryLocation?.longitude != null) {
    return {
      latitude: Number(order.deliveryLocation.latitude),
      longitude: Number(order.deliveryLocation.longitude),
    };
  }
  if (order.latitude != null && order.longitude != null) {
    return {
      latitude: Number(order.latitude),
      longitude: Number(order.longitude),
    };
  }
  return null;
};
