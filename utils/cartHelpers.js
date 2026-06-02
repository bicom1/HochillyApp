import { resolveItemImage } from "./menuImageResolver";

/** Normalize cart items so images & ids survive storage round-trips */
export const normalizeCartItem = (item) => {
  const type = item.type || "menu";
  let imageUrl = null;
  let imageAsset = null;
  let imageAssetName = item.imageAssetName || null;

  if (typeof item.image === "string" && item.image.startsWith("http")) {
    imageUrl = item.image;
  } else if (item.imageUrl) {
    imageUrl = item.imageUrl;
  } else if (typeof item.image === "number") {
    imageAsset = item.image;
  } else if (typeof item.imageAsset === "number") {
    imageAsset = item.imageAsset;
  } else if (typeof item.imageAsset === "string") {
    imageAssetName = item.imageAsset;
  } else if (item.image && typeof item.image === "object" && item.image.uri) {
    imageUrl = item.image.uri;
  }

  return {
    id: item.id,
    menuItemId: String(item.menuItemId || item.id || ""),
    name: item.name || "Menu item",
    price: parseFloat(item.price) || 0,
    quantity: parseInt(item.quantity, 10) || 1,
    type,
    restaurantId: item.restaurantId || null,
    category: item.category || null,
    imageUrl,
    imageAsset,
    imageAssetName,
  };
};

export const getCartItemImage = (item) => resolveItemImage(item);
export const getOrderItemImage = (item) => resolveItemImage(item);
