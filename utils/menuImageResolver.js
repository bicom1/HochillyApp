import { menuItems } from "../config/menuItems";
import { getImage } from "./imageMap";

const menuById = {};
menuItems.forEach((item) => {
  if (item?.id && item.image) {
    menuById[String(item.id)] = item.image;
  }
});

const sideImages = {
  1: require("../assets/images/pepsi1.png"),
  2: require("../assets/images/pepsi2.png"),
  3: require("../assets/images/pepsi3.png"),
  4: require("../assets/images/pepsi4.png"),
};

/**
 * Resolve React Native Image source for cart / order items.
 */
export const resolveItemImage = (item) => {
  if (!item) return require("../assets/images/logo.png");

  if (item.imageUrl && typeof item.imageUrl === "string") {
    return { uri: item.imageUrl };
  }

  if (typeof item.image === "string" && item.image.startsWith("http")) {
    return { uri: item.image };
  }

  if (item.imageAsset && typeof item.imageAsset === "number") {
    return item.imageAsset;
  }

  if (typeof item.image === "number") {
    return item.image;
  }

  if (item.imageAssetName || (typeof item.imageAsset === "string" && item.imageAsset)) {
    const name = item.imageAssetName || item.imageAsset;
    const mapped = getImage(name);
    if (mapped) return mapped;
  }

  const menuId = item.menuItemId || item.id;
  if (menuId && menuById[String(menuId)]) {
    return menuById[String(menuId)];
  }

  if (item.type === "side" && sideImages[item.id]) {
    return sideImages[item.id];
  }

  if (item.image && typeof item.image === "object" && !item.image.uri) {
    return item.image;
  }

  return require("../assets/images/logo.png");
};

export const getMenuImageById = (id) => menuById[String(id)] || null;
