/** Category tabs — ids must match mapWooCategoryToAppCategory in utils/woocommerce.js */
export const MENU_CATEGORIES = [
  { id: "all", name: "All", icon: "🍽️" },
  { id: "biryani", name: "Biryani", icon: "🍛" },
  { id: "karahi", name: "Karahi", icon: "🥘" },
  { id: "handi", name: "Handi", icon: "🍲" },
  { id: "sandwiches-burgers", name: "Sandwiches & Burgers", icon: "🍔" },
  { id: "barbecue", name: "Barbecue", icon: "🍖" },
  { id: "chinese", name: "Chinese", icon: "🥡" },
  { id: "appetizer-sides", name: "Appetizers & Sides", icon: "🥗" },
  { id: "paratha", name: "Paratha Roll", icon: "🌯" },
  { id: "puri", name: "Puri", icon: "🍞" },
  { id: "fry-eggs", name: "Fry Eggs", icon: "🍳" },
  { id: "soups", name: "Soups", icon: "🍜" },
  { id: "salads", name: "Salads", icon: "🥬" },
  { id: "tandoor", name: "Tandoor", icon: "🔥" },
  { id: "desserts", name: "Desserts", icon: "🍰" },
  { id: "hot-beverages", name: "Hot Beverages", icon: "☕" },
  { id: "cold-beverages", name: "Cold Beverages", icon: "🥤" },
  { id: "lassi-glass", name: "Lassi", icon: "🥛" },
  { id: "breakfast", name: "Breakfast", icon: "🌅" },
];

export function categoriesWithProducts(items) {
  const used = new Set(items.map((i) => i.category).filter(Boolean));
  return MENU_CATEGORIES.filter(
    (c) => c.id === "all" || used.has(c.id)
  );
}
