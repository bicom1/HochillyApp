import axios from "axios";
import Constants from "expo-constants";

function getExtra() {
  return (
    Constants.expoConfig?.extra ??
    Constants.manifest2?.extra ??
    Constants.manifest?.extra ??
    {}
  );
}

export function getWooConfig() {
  const extra = getExtra();

  const baseUrl =
    extra.wcBaseUrl?.replace(/\/$/, "") ||
    process.env.EXPO_PUBLIC_WC_BASE_URL?.replace(/\/$/, "") ||
    "https://houseofchilli.pk/wp-json/wc/v3";

  const consumerKey =
    extra.wcConsumerKey || process.env.EXPO_PUBLIC_WC_CONSUMER_KEY || "";

  const consumerSecret =
    extra.wcConsumerSecret || process.env.EXPO_PUBLIC_WC_CONSUMER_SECRET || "";

  return { baseUrl, consumerKey, consumerSecret };
}

export function isWooConfigured() {
  const { consumerKey, consumerSecret } = getWooConfig();
  return Boolean(consumerKey && consumerSecret);
}

function createClient() {
  const { baseUrl, consumerKey, consumerSecret } = getWooConfig();
  return axios.create({
    baseURL: baseUrl,
    timeout: 45000,
    headers: {
      "Cache-Control": "no-cache, no-store",
      Pragma: "no-cache",
    },
    auth:
      consumerKey && consumerSecret
        ? { username: consumerKey, password: consumerSecret }
        : undefined,
  });
}

/** Read the active selling price from a WooCommerce product or variation */
export function parseProductPrice(product) {
  if (!product) return null;

  const price = product.price;
  if (price !== undefined && price !== null && String(price).trim() !== "") {
    const parsed = parseFloat(String(price));
    if (!Number.isNaN(parsed)) return parsed;
  }

  if (product.on_sale && product.sale_price) {
    const sale = parseFloat(String(product.sale_price));
    if (!Number.isNaN(sale)) return sale;
  }

  if (product.regular_price) {
    const regular = parseFloat(String(product.regular_price));
    if (!Number.isNaN(regular)) return regular;
  }

  if (product.type === "variable") return null;
  return 0;
}

function parsePrice(product) {
  return parseProductPrice(product);
}

export function mapWooCategoryToAppCategory(wooCategories = []) {
  if (!wooCategories.length) return "all";

  const haystack = wooCategories
    .map(
      (c) => `${(c.slug || "").toLowerCase()} ${(c.name || "").toLowerCase()}`
    )
    .join(" ");

  const rules = [
    ["appetizer-sides", "appetizer-sides"],
    ["appetizer", "appetizer-sides"],
    ["sides", "appetizer-sides"],
    ["sandwiches-burgers", "sandwiches-burgers"],
    ["sandwich", "sandwiches-burgers"],
    ["burger", "sandwiches-burgers"],
    ["burgers", "sandwiches-burgers"],
    ["barbecue", "barbecue"],
    ["bbq", "barbecue"],
    ["chinese", "chinese"],
    ["biryani", "biryani"],
    ["karahi", "karahi"],
    ["handi", "handi"],
    ["paratha", "paratha"],
    ["roll", "paratha"],
    ["soups", "soups"],
    ["soup", "soups"],
    ["salads", "salads"],
    ["salad", "salads"],
    ["tandoor", "tandoor"],
    ["desserts", "desserts"],
    ["dessert", "desserts"],
    ["sweet", "desserts"],
    ["hot-beverages", "hot-beverages"],
    ["hot beverage", "hot-beverages"],
    ["tea", "hot-beverages"],
    ["coffee", "hot-beverages"],
    ["cold-beverages", "cold-beverages"],
    ["cold beverage", "cold-beverages"],
    ["lassi-glass", "lassi-glass"],
    ["lassi", "lassi-glass"],
    ["drink", "cold-beverages"],
    ["beverage", "cold-beverages"],
    ["breakfast", "breakfast"],
    ["puri", "puri"],
    ["egg", "fry-eggs"],
    ["fry egg", "fry-eggs"],
  ];

  for (const [needle, catId] of rules) {
    if (haystack.includes(needle)) return catId;
  }

  return "all";
}

function stripHtml(html) {
  if (!html || typeof html !== "string") return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Append version query so updated WooCommerce images refresh in the app */
function withCacheBust(url, version) {
  if (!url || !version) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}v=${encodeURIComponent(String(version))}`;
}

export function wooProductToMenuItem(product, imageFallback) {
  const cats = product.categories || [];
  const category = mapWooCategoryToAppCategory(cats);
  const cacheVersion =
    product.date_modified_gmt ||
    product.date_modified ||
    product.modified ||
    product.id;
  const rawImages = (product.images || []).map((img) => img?.src).filter(Boolean);
  const images = rawImages.map((uri) => withCacheBust(uri, cacheVersion));
  let price = parsePrice(product);
  const img0 = images[0] || null;

  return {
    id: String(product.id),
    wcProductId: product.id,
    menuItemId: String(product.id),
    name: product.name?.replace(/&amp;/g, "&") || "Item",
    description: stripHtml(
      product.short_description || product.description || ""
    ),
    price: price ?? 0,
    category,
    image: img0 ? { uri: img0 } : imageFallback,
    imageUrl: img0 || null,
    images: images.length
      ? images.map((uri) => ({ uri }))
      : img0
        ? [{ uri: img0 }]
        : [],
    source: "woocommerce",
    stock_status: product.stock_status,
    type: product.type,
    permalink: product.permalink,
    dateModified: cacheVersion,
    available: product.stock_status !== "outofstock",
  };
}

export async function fetchWooProducts({ perPage = 100, page = 1 } = {}) {
  const client = createClient();
  if (!isWooConfigured()) {
    return {
      products: [],
      totalPages: 0,
      error: new Error("WooCommerce keys not configured"),
    };
  }
  try {
    const { data, headers } = await client.get("/products", {
      params: { per_page: perPage, page, status: "publish", _t: Date.now() },
    });
    const totalPages = parseInt(
      headers?.["x-wp-totalpages"] || headers?.["X-WP-TotalPages"] || "1",
      10
    );
    return {
      products: Array.isArray(data) ? data : [],
      totalPages: Number.isFinite(totalPages) ? totalPages : 1,
      error: null,
    };
  } catch (e) {
    console.warn("[WooCommerce] fetch products", e?.response?.data || e.message);
    return { products: [], totalPages: 0, error: e };
  }
}

export async function checkWooCommerceConnection() {
  if (!isWooConfigured()) {
    return {
      ok: false,
      message:
        "Add EXPO_PUBLIC_WC_CONSUMER_KEY and EXPO_PUBLIC_WC_CONSUMER_SECRET to .env",
      productCount: 0,
    };
  }
  try {
    const client = createClient();
    const { data, headers } = await client.get("/products", {
      params: { per_page: 1, page: 1, status: "publish" },
    });
    const totalHeader =
      headers?.["x-wp-total"] ||
      headers?.["X-WP-Total"] ||
      (Array.isArray(data) ? String(data.length) : null);
    const productCount = totalHeader
      ? parseInt(String(totalHeader), 10)
      : Array.isArray(data)
        ? data.length
        : 0;
    return {
      ok: true,
      message: "Connected to WooCommerce",
      productCount: Number.isFinite(productCount) ? productCount : 0,
    };
  } catch (e) {
    const msg =
      e?.response?.data?.message ||
      e?.response?.data?.code ||
      e?.message ||
      "Request failed";
    return { ok: false, message: String(msg), productCount: 0 };
  }
}

export async function fetchAllWooProducts({ perPage = 100 } = {}) {
  if (!isWooConfigured()) {
    return {
      products: [],
      error: new Error("WooCommerce keys not configured"),
    };
  }

  const {
    products: firstPage,
    totalPages,
    error: firstError,
  } = await fetchWooProducts({ perPage, page: 1 });

  if (firstError) return { products: [], error: firstError };
  if (!firstPage.length || totalPages <= 1) {
    return { products: firstPage, error: null };
  }

  const remainingPages = Array.from(
    { length: totalPages - 1 },
    (_, i) => i + 2
  );

  const results = await Promise.all(
    remainingPages.map((page) => fetchWooProducts({ perPage, page }))
  );

  const all = [...firstPage];
  for (const { products } of results) {
    if (products?.length) all.push(...products);
  }

  const seen = new Set();
  const unique = all.filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  return { products: unique, error: null };
}

export async function fetchWooProduct(productId) {
  const client = createClient();
  if (!isWooConfigured()) {
    return {
      product: null,
      error: new Error("WooCommerce keys not configured"),
    };
  }
  try {
    const { data } = await client.get(`/products/${productId}`, {
      params: { _t: Date.now() },
    });
    return { product: data, error: null };
  } catch (e) {
    console.warn("[WooCommerce] fetch product", e?.response?.data || e.message);
    return { product: null, error: e };
  }
}

export async function fetchProductMinPriceIfVariable(productId, knownProduct = null) {
  const product =
    knownProduct ||
    (await fetchWooProduct(productId)).product;
  if (!product || product.type !== "variable") return null;
  try {
    const client = createClient();
    const { data } = await client.get(`/products/${productId}/variations`, {
      params: { per_page: 100, status: "publish", _t: Date.now() },
    });
    const list = Array.isArray(data) ? data : [];
    let min = Infinity;
    for (const v of list) {
      const pr = parseProductPrice(v);
      if (pr != null && !Number.isNaN(pr) && pr < min) min = pr;
    }
    return min === Infinity ? null : min;
  } catch {
    return null;
  }
}

/** Always resolve the current selling price — re-fetches variations for variable products */
export async function resolveLiveProductPrice(product) {
  if (!product) return 0;
  if (product.type === "variable") {
    const min = await fetchProductMinPriceIfVariable(product.id, product);
    return min ?? parseProductPrice(product) ?? 0;
  }
  return parseProductPrice(product) ?? 0;
}

export async function findCustomerByEmail(email) {
  const client = createClient();
  if (!isWooConfigured() || !email) return null;
  try {
    const { data } = await client.get("/customers", {
      params: { email: email.trim().toLowerCase(), per_page: 1 },
    });
    return Array.isArray(data) && data[0] ? data[0] : null;
  } catch {
    return null;
  }
}

export function buildLineItemsAndFeesFromCart(
  cart,
  { deliveryFee = 0, discount = 0 } = {}
) {
  const lineItems = [];
  const feeLines = [];

  for (const item of cart) {
    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    const unit = parseFloat(item.price) || 0;
    const lineTotal = unit * qty;

    const wcId =
      item.wcProductId ??
      (/^\d+$/.test(String(item.id)) ? parseInt(item.id, 10) : NaN);

    if (Number.isFinite(wcId) && wcId > 0) {
      const line = { product_id: wcId, quantity: qty };
      if (item.variation_id) {
        line.variation_id = item.variation_id;
      }
      lineItems.push(line);
    } else {
      feeLines.push({
        name: item.name,
        tax_status: "none",
        total: lineTotal.toFixed(2),
      });
    }
  }

  if (deliveryFee > 0) {
    feeLines.push({
      name: "Delivery fee",
      tax_status: "none",
      total: deliveryFee.toFixed(2),
    });
  }

  if (discount > 0) {
    feeLines.push({
      name: "Discount",
      tax_status: "none",
      total: (-discount).toFixed(2),
    });
  }

  return { lineItems, feeLines, discountNote: discount > 0 ? discount : 0 };
}

export async function createWooCommerceOrder({
  billing,
  shipping,
  lineItems,
  feeLines = [],
  shippingLines = [],
  customerNote = "",
  metaData = [],
  paymentMethod = "cod",
  paymentMethodTitle = "Cash on Delivery",
}) {
  const client = createClient();
  if (!isWooConfigured()) {
    throw new Error("WooCommerce is not configured");
  }

  const payload = {
    payment_method: paymentMethod,
    payment_method_title: paymentMethodTitle,
    set_paid: false,
    billing,
    shipping,
    line_items: lineItems,
    fee_lines: feeLines,
    shipping_lines: shippingLines,
    customer_note: customerNote,
    meta_data: metaData,
  };

  const { data } = await client.post("/orders", payload);
  return data;
}
