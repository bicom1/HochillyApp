import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppState } from "react-native";
import { menuItems as localMenuItems } from "../config/menuItems";
import { categoriesWithProducts, MENU_CATEGORIES } from "../config/menuCategories";
import {
  fetchAllWooProducts,
  fetchWooProduct,
  isWooConfigured,
  resolveLiveProductPrice,
  wooProductToMenuItem,
} from "../utils/woocommerce";

const logoFallback = require("../assets/images/logo.png");
const PRICE_REFRESH_MS = 60_000;

const MenuContext = createContext(null);

export const useMenu = () => {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error("useMenu must be used within MenuProvider");
  return ctx;
};

async function mapWooProducts(products) {
  const mapped = await Promise.all(
    products.map(async (product) => {
      const livePrice = await resolveLiveProductPrice(product);
      const item = wooProductToMenuItem(product, logoFallback);
      return { ...item, price: livePrice };
    })
  );
  return mapped.filter((i) => i.available !== false);
}

export function MenuProvider({ children }) {
  const [items, setItems] = useState(() =>
    isWooConfigured() ? [] : localMenuItems
  );
  const [categories, setCategories] = useState(MENU_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState(isWooConfigured() ? "woocommerce" : "local");
  const [error, setError] = useState(null);

  const applyMenu = useCallback((menuItems, menuSource) => {
    setItems(menuItems);
    setCategories(categoriesWithProducts(menuItems));
    setSource(menuSource);
  }, []);

  const refreshMenu = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      if (isWooConfigured()) {
        const { products, error: wooError } = await fetchAllWooProducts();
        if (!wooError) {
          const mapped = await mapWooProducts(products);
          applyMenu(mapped, "woocommerce");
          return mapped;
        }
        setError(wooError.message || "WooCommerce sync failed");
        console.warn("[Menu] WooCommerce:", wooError.message);
        return;
      }
      applyMenu(localMenuItems, "local");
      return localMenuItems;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [applyMenu]);

  useEffect(() => {
    refreshMenu();
  }, [refreshMenu]);

  // Re-fetch prices while the app is open and when returning from background
  useEffect(() => {
    const interval = setInterval(() => {
      if (AppState.currentState === "active") {
        refreshMenu(true);
      }
    }, PRICE_REFRESH_MS);

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshMenu(true);
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [refreshMenu]);

  const getItemById = useCallback(
    (id) => items.find((item) => String(item.id) === String(id)),
    [items]
  );

  const getLivePrice = useCallback(
    (id) => {
      const item = getItemById(id);
      const price = parseFloat(item?.price);
      return Number.isNaN(price) ? 0 : price;
    },
    [getItemById]
  );

  const fetchItemById = useCallback(
    async (id, { force = false } = {}) => {
      if (!force) {
        const cached = getItemById(id);
        if (cached) return cached;
      }

      if (!isWooConfigured()) {
        return localMenuItems.find((item) => String(item.id) === String(id)) || null;
      }

      const { product, error: fetchError } = await fetchWooProduct(id);
      if (!product || fetchError) {
        if (fetchError?.response?.status === 404) {
          setItems((prev) =>
            prev.filter((p) => String(p.id) !== String(id))
          );
        }
        return null;
      }

      const livePrice = await resolveLiveProductPrice(product);
      const item = { ...wooProductToMenuItem(product, logoFallback), price: livePrice };

      setItems((prev) => {
        const exists = prev.some((p) => String(p.id) === String(item.id));
        if (exists) {
          return prev.map((p) => (String(p.id) === String(item.id) ? item : p));
        }
        return [...prev, item];
      });

      return item;
    },
    [getItemById]
  );

  const value = useMemo(
    () => ({
      items,
      categories,
      loading,
      refreshing,
      source,
      error,
      refreshMenu,
      getItemById,
      getLivePrice,
      fetchItemById,
      isWooEnabled: isWooConfigured(),
    }),
    [
      items,
      categories,
      loading,
      refreshing,
      source,
      error,
      refreshMenu,
      getItemById,
      getLivePrice,
      fetchItemById,
    ]
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}
