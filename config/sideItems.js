import pepsi1 from "../assets/images/pepsi1.png";
import pepsi2 from "../assets/images/pepsi2.png";
import pepsi3 from "../assets/images/pepsi3.png";
import pepsi4 from "../assets/images/pepsi4.png";

/** Drinks & add-ons — stable ids + imageAssetName for cart / order history */
export const SIDE_ITEMS = [
  {
    id: 1,
    name: "Soft Drinks",
    image: pepsi1,
    imageAssetName: "pepsi1.png",
    price: 50,
    type: "side",
  },
  {
    id: 2,
    name: "Blue Lagoon",
    image: pepsi2,
    imageAssetName: "pepsi2.png",
    price: 60,
    type: "side",
  },
  {
    id: 3,
    name: "Orange Blast",
    image: pepsi3,
    imageAssetName: "pepsi3.png",
    price: 55,
    type: "side",
  },
  {
    id: 4,
    name: "Berry Punch",
    image: pepsi4,
    imageAssetName: "pepsi4.png",
    price: 65,
    type: "side",
  },
];

export const sideCartId = (id) => `side-${id}`;

export const getSideItemById = (id) =>
  SIDE_ITEMS.find((s) => s.id === Number(id)) || null;

export const getSideItemByName = (name) => {
  if (!name) return null;
  const key = name.trim().toLowerCase();
  return SIDE_ITEMS.find((s) => s.name.trim().toLowerCase() === key) || null;
};
