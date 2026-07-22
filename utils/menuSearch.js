import { MENU_CATEGORIES } from "../config/menuCategories";

const categoryNameById = Object.fromEntries(
  MENU_CATEGORIES.map((c) => [c.id, c.name.toLowerCase()])
);

export function getCategoryDisplayName(categoryId) {
  if (!categoryId) return "";
  return categoryNameById[categoryId] || String(categoryId).replace(/-/g, " ");
}

/** Client-side search across product name, description, and category labels */
export function itemMatchesSearch(item, query, categories = MENU_CATEGORIES) {
  if (!query?.trim()) return true;

  const q = query.toLowerCase().trim();
  const name = (item.name || "").toLowerCase();
  const description = (item.description || "").toLowerCase();
  const categoryId = (item.category || "").toLowerCase();
  const categoryLabel = getCategoryDisplayName(item.category);

  if (name.includes(q)) return true;
  if (description.includes(q)) return true;
  if (categoryId.includes(q)) return true;
  if (categoryLabel.includes(q)) return true;

  const cat = categories.find((c) => c.id === item.category);
  if (cat?.name?.toLowerCase().includes(q)) return true;

  return false;
}
