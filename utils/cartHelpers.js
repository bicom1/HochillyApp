import {
  resolveItemImage,
  resolveOrderLineImage,
  parseSideItemId,
  getSideImageAssetName,
  getConfigImageAssetName,
} from "./menuImageResolver";
import { menuItems } from "../config/menuItems";

const pickHttpUrl = (item) => {
  if (item.imageUrl && typeof item.imageUrl === "string") return item.imageUrl;
  if (item.image?.uri && typeof item.image.uri === "string") return item.image.uri;
  if (typeof item.image === "string" && item.image.startsWith("http")) return item.image;
  if (typeof item.image === "string" && item.image.startsWith("https")) return item.image;
  return null;
};

const pickAssetName = (item) => {
  if (item.imageAssetName && typeof item.imageAssetName === "string") {
    return item.imageAssetName;
  }
  if (typeof item.imageAsset === "string" && item.imageAsset) {
    return item.imageAsset;
  }

  const fromResolver = getConfigImageAssetName(item);
  if (fromResolver) return fromResolver;

  const menuId = item.menuItemId || item.id;
  const fromConfig = menuItems.find((m) => String(m.id) === String(menuId));
  if (fromConfig?.imageAsset) return fromConfig.imageAsset;

  const sideId = parseSideItemId(item);
  if (sideId) return getSideImageAssetName(sideId);

  return null;
};

/** Normalize cart items so images & ids survive AsyncStorage / Firestore round-trips */
export const normalizeCartItem = (item) => {
  const type = item.type || "menu";
  const sideItemId =
    type === "side" ? parseSideItemId(item) : item.sideItemId ?? null;

  return {
    id: item.id,
    menuItemId: String(item.menuItemId || (type === "menu" ? item.id : "") || ""),
    wcProductId: item.wcProductId ?? (/^\d+$/.test(String(item.id)) ? parseInt(item.id, 10) : null),
    sideItemId: sideItemId || null,
    name: item.name || "Menu item",
    price: parseFloat(item.price) || 0,
    quantity: parseInt(item.quantity, 10) || 1,
    type,
    restaurantId: item.restaurantId || null,
    category: item.category || null,
    imageUrl: pickHttpUrl(item),
    imageAssetName: pickAssetName(item),
  };
};

/** Build payload when adding to cart — always includes storable image fields */
export const buildCartItemPayload = (item, extra = {}) => {
  const type = extra.type || item.type || "menu";
  const base = {
    ...item,
    ...extra,
    type,
    menuItemId: extra.menuItemId ?? item.menuItemId ?? item.id,
    wcProductId:
      extra.wcProductId ??
      item.wcProductId ??
      (/^\d+$/.test(String(extra.menuItemId ?? item.menuItemId ?? item.id))
        ? parseInt(String(extra.menuItemId ?? item.menuItemId ?? item.id), 10)
        : null),
    imageUrl: pickHttpUrl(item) || pickHttpUrl(extra) || null,
    imageAssetName: pickAssetName({ ...item, ...extra }) || null,
  };

  if (type === "side") {
    const sideId = parseSideItemId({ ...item, ...extra });
    if (sideId) {
      base.sideItemId = sideId;
      base.imageAssetName =
        base.imageAssetName || getSideImageAssetName(sideId);
    }
  }

  return base;
};

export const getCartItemImage = (item) => resolveItemImage(item);
export const getOrderItemImage = (item, catalog = null) =>
  resolveOrderLineImage(item, catalog);
