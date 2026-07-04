import { normalizeCartItem } from "./cartHelpers";
import { RESTAURANT_ID } from "../constants/restaurant";

/** Convert a single line item from a past order into a cart-ready item */
export function orderItemToCartItem(orderItem) {
  if (!orderItem?.name) return null;
  const type = orderItem.type || "menu";
  const id = orderItem.id ?? orderItem.menuItemId;
  if (id == null || id === "") return null;

  return normalizeCartItem({
    id: String(id),
    menuItemId: String(orderItem.menuItemId || orderItem.id),
    wcProductId: orderItem.wcProductId ?? null,
    name: orderItem.name,
    price: parseFloat(orderItem.price) || 0,
    quantity: parseInt(orderItem.quantity, 10) || 1,
    type,
    category: orderItem.category || null,
    imageUrl: orderItem.imageUrl || null,
    imageAssetName: orderItem.imageAssetName || null,
    restaurantId: RESTAURANT_ID,
  });
}

/** All cart items from an order document */
export function orderItemsFromOrder(order) {
  if (!order?.items?.length) return [];
  return order.items.map(orderItemToCartItem).filter(Boolean);
}

const parseDate = (raw) => {
  if (!raw) return null;
  const d = raw?.seconds ? new Date(raw.seconds * 1000) : new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Summary stats for order history header */
export function getOrderHistorySummary(orders = []) {
  let totalSpent = 0;
  let lastOrderDate = null;

  for (const order of orders) {
    totalSpent += Number(order.totalAmount) || 0;
    const d = parseDate(order.createdAt);
    if (d && (!lastOrderDate || d > lastOrderDate)) lastOrderDate = d;
  }

  return {
    totalOrders: orders.length,
    totalSpent,
    lastOrderDate,
  };
}

/** Most frequently ordered menu items across all orders */
export function getFrequentOrderItems(orders = [], limit = 8) {
  const map = new Map();

  for (const order of orders) {
    for (const item of order.items || []) {
      const key = String(item.menuItemId || item.id || item.name);
      const prev = map.get(key);
      if (prev) {
        prev.orderCount += 1;
        prev.totalQty += parseInt(item.quantity, 10) || 1;
      } else {
        map.set(key, {
          ...item,
          orderCount: 1,
          totalQty: parseInt(item.quantity, 10) || 1,
        });
      }
    }
  }

  return [...map.values()]
    .sort((a, b) => b.orderCount - a.orderCount || b.totalQty - a.totalQty)
    .slice(0, limit);
}

export const isActiveOrder = (order) => {
  const s = (order?.status || order?.deliveryStatus || "pending").toLowerCase();
  return s !== "delivered" && s !== "cancelled";
};

export const isHistoryOrder = (order) => !isActiveOrder(order);
