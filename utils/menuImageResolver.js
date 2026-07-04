import { menuItems } from "../config/menuItems";
import { SIDE_ITEMS, getSideItemByName } from "../config/sideItems";
import { lookupMenuAsset, menuAssetMap } from "./menuAssetMap";

const FALLBACK = require("../assets/images/logo.png");

/** require() module → asset filename */
const requireToAssetName = new Map();
Object.entries(menuAssetMap).forEach(([name, mod]) => {
  requireToAssetName.set(mod, name);
});

/** menu id → bundled image */
const menuById = {};
/** menu name (lower) → bundled image */
const menuByName = {};
/** menu id / name → storable asset filename */
const configAssetById = {};
const configAssetByName = {};

menuItems.forEach((item) => {
  const assetName = item?.image ? requireToAssetName.get(item.image) : null;

  if (item?.id && item.image) {
    menuById[String(item.id)] = item.image;
    if (assetName) configAssetById[String(item.id)] = assetName;
  }
  if (item?.name && item.image) {
    const key = item.name.trim().toLowerCase();
    menuByName[key] = item.image;
    if (assetName) configAssetByName[key] = assetName;
  }
});

const sideImages = {
  1: require("../assets/images/pepsi1.png"),
  2: require("../assets/images/pepsi2.png"),
  3: require("../assets/images/pepsi3.png"),
  4: require("../assets/images/pepsi4.png"),
};

const SIDE_ASSET_NAMES = {
  1: "pepsi1.png",
  2: "pepsi2.png",
  3: "pepsi3.png",
  4: "pepsi4.png",
};

const sideByName = {};
SIDE_ITEMS.forEach((s) => {
  sideByName[s.name.trim().toLowerCase()] = s.id;
});

export const isSideLineItem = (item) =>
  item?.type === "side" ||
  String(item?.id || "").startsWith("side-") ||
  !!getSideItemByName(item?.name);

/** Resolve storable asset filename for local menu / drinks */
export const getConfigImageAssetName = (item) => {
  if (!item) return null;

  if (item.imageAssetName) return item.imageAssetName;

  const sideId = parseSideItemId(item);
  if (sideId) return getSideImageAssetName(sideId);

  const sideByName = getSideItemByName(item.name);
  if (sideByName?.imageAssetName) return sideByName.imageAssetName;

  const keys = [item.menuItemId, item.id].filter((k) => k != null && k !== "");
  for (const k of keys) {
    if (configAssetById[String(k)]) return configAssetById[String(k)];
  }

  if (item.name) {
    const byName = configAssetByName[item.name.trim().toLowerCase()];
    if (byName) return byName;
  }

  return null;
};

const resolveSideImage = (item) => {
  if (!item) return null;

  const sideId = parseSideItemId(item);
  if (sideId && sideImages[sideId]) return sideImages[sideId];

  const byName = getSideItemByName(item.name);
  if (byName?.image) return byName.image;

  const assetName =
    item.imageAssetName ||
    (sideId ? getSideImageAssetName(sideId) : null) ||
    (byName?.imageAssetName ?? null);
  if (assetName) {
    const mapped = lookupMenuAsset(assetName);
    if (mapped) return mapped;
  }

  return null;
};

export const parseSideItemId = (item) => {
  if (item?.sideItemId != null) return Number(item.sideItemId);
  const id = String(item?.id || "");
  if (id.startsWith("side-")) {
    const n = parseInt(id.replace("side-", ""), 10);
    return Number.isNaN(n) ? null : n;
  }
  if (item?.type === "side") {
    const n = parseInt(id, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= SIDE_ITEMS.length) return n;
  }
  return null;
};

/** Build lookup maps from live menu + static config (WooCommerce + local) */
export const buildMenuCatalogIndex = (menuList = []) => {
  const byId = new Map();
  const byName = new Map();
  const byWcId = new Map();

  const register = (entry) => {
    if (!entry) return;
    const id = entry.id != null && entry.id !== "" ? String(entry.id) : null;
    const menuItemId =
      entry.menuItemId != null && entry.menuItemId !== ""
        ? String(entry.menuItemId)
        : null;
    const wcId =
      entry.wcProductId != null && entry.wcProductId !== ""
        ? String(entry.wcProductId)
        : null;

    if (id) byId.set(id, entry);
    if (menuItemId) byId.set(menuItemId, entry);
    if (wcId) {
      byWcId.set(wcId, entry);
      byId.set(wcId, entry);
    }
    if (entry.name) {
      byName.set(entry.name.trim().toLowerCase(), entry);
    }
  };

  menuItems.forEach(register);
  menuList.forEach(register);

  SIDE_ITEMS.forEach((side) => {
    register({
      ...side,
      id: `side-${side.id}`,
      menuItemId: `side-${side.id}`,
      image: side.image,
      imageAssetName: side.imageAssetName,
      type: "side",
    });
  });

  return { byId, byName, byWcId };
};

export const findMenuCatalogItem = (item, catalog) => {
  if (!item || !catalog) return null;
  if (isSideLineItem(item)) return null;

  const keys = [item.menuItemId, item.id, item.wcProductId].filter(
    (k) => k != null && k !== ""
  );

  for (const k of keys) {
    const s = String(k);
    if (catalog.byId.has(s)) return catalog.byId.get(s);
    if (catalog.byWcId?.has(s)) return catalog.byWcId.get(s);
  }

  if (item.name) {
    const exact = catalog.byName.get(item.name.trim().toLowerCase());
    if (exact && !isSideLineItem(exact)) return exact;
  }

  return null;
};

/** Merge saved order line with current menu so images & prices stay accurate */
export const enrichLineItemWithMenu = (item, catalog) => {
  if (!item) return item;
  if (isSideLineItem(item)) return item;

  const ref = findMenuCatalogItem(item, catalog);
  if (!ref) return item;

  const imageUrl =
    item.imageUrl ||
    ref.imageUrl ||
    (ref.image?.uri ? ref.image.uri : null) ||
    null;

  return {
    ...item,
    name: item.name || ref.name,
    price: item.price ?? ref.price,
    category: item.category || ref.category,
    imageUrl,
    imageAssetName:
      item.imageAssetName || ref.imageAssetName || ref.imageAsset || null,
    wcProductId: item.wcProductId ?? ref.wcProductId ?? null,
    menuItemId: String(
      item.menuItemId || ref.menuItemId || ref.id || item.id || ""
    ),
    id: item.id ?? ref.id,
    _catalogImage: ref.image && !ref.image.uri ? ref.image : null,
  };
};

/** Normalize an order line item for display (My Orders, receipt, reorder) */
export const enrichOrderLineItem = (item, catalog = null) => {
  if (!item) return item;

  const base = isSideLineItem(item)
    ? {
        ...item,
        type: item.type || "side",
        imageAssetName:
          item.imageAssetName || getConfigImageAssetName(item) || null,
      }
    : catalog
      ? enrichLineItemWithMenu(item, catalog)
      : item;

  return {
    ...base,
    imageAssetName: base.imageAssetName || getConfigImageAssetName(base) || null,
  };
};

const resolveImageCore = (item, catalog = null) => {
  if (!item) return FALLBACK;

  const normalized = catalog ? enrichOrderLineItem(item, catalog) : item;

  if (isSideLineItem(normalized)) {
    const sideImg = resolveSideImage(normalized);
    if (sideImg) return sideImg;
  }

  const enriched = catalog
    ? enrichLineItemWithMenu(normalized, catalog)
    : normalized;

  const url =
    enriched.imageUrl ||
    enriched.image?.uri ||
    (typeof enriched.image === "string" && enriched.image.startsWith("http")
      ? enriched.image
      : null);
  if (url) return { uri: url };

  if (enriched._catalogImage) return enriched._catalogImage;

  if (enriched.image && !enriched.image.uri) {
    return enriched.image;
  }

  const assetName =
    enriched.imageAssetName ||
    getConfigImageAssetName(enriched) ||
    (typeof enriched.imageAsset === "string" ? enriched.imageAsset : null);
  if (assetName) {
    const mapped = lookupMenuAsset(assetName);
    if (mapped) return mapped;
  }

  const menuId =
    enriched.menuItemId || (enriched.type !== "side" ? enriched.id : null);
  if (menuId && menuById[String(menuId)]) {
    return menuById[String(menuId)];
  }

  if (isSideLineItem(enriched)) {
    const sideImg = resolveSideImage(enriched);
    if (sideImg) return sideImg;
  }

  if (enriched.name && menuByName[enriched.name.trim().toLowerCase()]) {
    return menuByName[enriched.name.trim().toLowerCase()];
  }

  if (catalog) {
    const ref = findMenuCatalogItem(enriched, catalog);
    if (ref?.image) {
      if (ref.image.uri) return { uri: ref.image.uri };
      return ref.image;
    }
  }

  return FALLBACK;
};

/**
 * Resolve React Native Image source for cart / order / checkout items.
 * Uses stable string keys (menuItemId, imageAssetName, imageUrl) — never
 * persisted require() numeric ids from AsyncStorage.
 */
export const resolveItemImage = (item) => resolveImageCore(item, null);

/** Order history — resolves from saved order data + live menu catalog */
export const resolveOrderLineImage = (item, catalog = null) =>
  resolveImageCore(item, catalog);

export const getMenuImageById = (id) => menuById[String(id)] || null;

export const getSideImageAssetName = (sideId) => SIDE_ASSET_NAMES[sideId] || null;
