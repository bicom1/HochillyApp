import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { menuItems as localMenuItems } from "../config/menuItems";
import { categoriesWithProducts, MENU_CATEGORIES } from "../config/menuCategories";
import {
  fetchAllWooProducts,
  fetchProductMinPriceIfVariable,
  fetchWooProduct,
  isWooConfigured,
  wooProductToMenuItem,
} from "../utils/woocommerce";

const logoFallback = require("../assets/images/logo.png");

const MenuContext = createContext(null);

export const useMenu = () => {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error("useMenu must be used within MenuProvider");
  return ctx;
};

async function mapWooProducts(products) {
  const mapped = await Promise.all(
    products.map(async (product) => {
      let item = wooProductToMenuItem(product, logoFallback);
      if (product.type === "variable" && (!item.price || item.price === 0)) {
        const min = await fetchProductMinPriceIfVariable(product.id);
        if (min) item = { ...item, price: min };
      }
      return item;
    })
  );
  return mapped.filter((i) => i.available !== false);
}

export function MenuProvider({ children }) {
  const [items, setItems] = useState(localMenuItems);
  const [categories, setCategories] = useState(MENU_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState("local");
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
        if (!wooError && products.length > 0) {
          const mapped = await mapWooProducts(products);
          applyMenu(mapped, "woocommerce");
          return mapped;
        }
        if (wooError) {
          setError(wooError.message || "WooCommerce sync failed");
          console.warn("[Menu] WooCommerce:", wooError.message);
        }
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

  const getItemById = useCallback(
    (id) => items.find((item) => String(item.id) === String(id)),
    [items]
  );

  const fetchItemById = useCallback(
    async (id) => {
      const cached = getItemById(id);
      if (cached) return cached;

      if (!isWooConfigured()) {
        return localMenuItems.find((item) => String(item.id) === String(id)) || null;
      }

      const { product, error: fetchError } = await fetchWooProduct(id);
      if (!product || fetchError) return null;

      let item = wooProductToMenuItem(product, logoFallback);
      if (product.type === "variable" && (!item.price || item.price === 0)) {
        const min = await fetchProductMinPriceIfVariable(product.id);
        if (min) item = { ...item, price: min };
      }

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
      fetchItemById,
    ]
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}
