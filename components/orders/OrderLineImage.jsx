import React, { useMemo, useState } from "react";
import { View, Image } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getOrderItemImage } from "../../utils/cartHelpers";
import {
  buildMenuCatalogIndex,
  enrichOrderLineItem,
  getConfigImageAssetName,
  isSideLineItem,
} from "../../utils/menuImageResolver";
import { lookupMenuAsset } from "../../utils/menuAssetMap";

const LOGO = require("../../assets/images/logo.png");

/**
 * Product image for order history — resolves from saved order data + live menu catalog.
 */
export default function OrderLineImage({
  item,
  catalog,
  className = "",
  style,
  resizeMode = "contain",
  iconSize = 22,
}) {
  const [failedUrl, setFailedUrl] = useState(false);

  const displayItem = useMemo(() => {
    const cat = catalog || buildMenuCatalogIndex([]);
    return enrichOrderLineItem(item, cat);
  }, [item, catalog]);

  const { primary, bundledFallback } = useMemo(() => {
    const cat = catalog || buildMenuCatalogIndex([]);
    const remote = getOrderItemImage(displayItem, cat);
    const assetName = getConfigImageAssetName(displayItem);
    const bundled = assetName ? lookupMenuAsset(assetName) : null;
    return { primary: remote, bundledFallback: bundled };
  }, [displayItem, catalog]);

  const source = useMemo(() => {
    if (failedUrl && bundledFallback) return bundledFallback;
    if (primary?.uri && failedUrl) {
      return bundledFallback || LOGO;
    }
    return primary || bundledFallback || LOGO;
  }, [primary, bundledFallback, failedUrl]);

  const isRemote = !!source?.uri;

  if (!item?.name && !source) {
    return (
      <View
        className={`items-center justify-center bg-gray-100 ${className}`}
        style={style}
      >
        <Ionicons name="fast-food-outline" size={iconSize} color="#9CA3AF" />
      </View>
    );
  }

  return (
    <View
      className={`items-center justify-center bg-gray-50 overflow-hidden ${className}`}
      style={style}
    >
      <Image
        source={source}
        style={{ width: "88%", height: "88%" }}
        resizeMode={isSideLineItem(displayItem) ? "contain" : resizeMode}
        onError={() => {
          if (isRemote && !failedUrl) setFailedUrl(true);
        }}
      />
    </View>
  );
}
