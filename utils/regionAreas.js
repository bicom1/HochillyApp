import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFlatAreasForRegion, getRegionById } from "../constants/deliveryRegions";
import { searchAddresses } from "./nominatimService";

const CACHE_PREFIX = "osm_areas_";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const REGION_SEARCH = {
  islamabad: "Islamabad sector area",
  rawalpindi: "Rawalpindi sector area",
};

export async function getDynamicAreasForRegion(regionId) {
  const staticAreas = getFlatAreasForRegion(regionId);
  const cacheKey = `${CACHE_PREFIX}${regionId}`;

  try {
    const raw = await AsyncStorage.getItem(cacheKey);
    if (raw) {
      const { ts, areas } = JSON.parse(raw);
      if (Date.now() - ts < CACHE_TTL_MS && areas?.length) {
        return mergeAreas(staticAreas, areas);
      }
    }
  } catch {
    /* ignore */
  }

  try {
    const region = getRegionById(regionId);
    const query = REGION_SEARCH[regionId] || region.name;
    const results = await searchAddresses(query, region.bbox, 20);

    const osmAreas = results
      .map((r) => {
        const parts = r.displayName?.split(",") || [];
        const suburb = r.area || parts[0]?.trim();
        if (!suburb) return null;
        if (suburb.length > 60) return suburb.slice(0, 60);
        return suburb;
      })
      .filter(Boolean);

    const merged = mergeAreas(staticAreas, osmAreas);
    await AsyncStorage.setItem(
      cacheKey,
      JSON.stringify({ ts: Date.now(), areas: osmAreas })
    );
    return merged;
  } catch (e) {
    console.warn("OSM area load failed, using static list:", e.message);
    return staticAreas;
  }
}

export async function searchAreasInRegion(regionId, query) {
  if (!query?.trim() || query.trim().length < 2) {
    return getDynamicAreasForRegion(regionId);
  }

  const region = getRegionById(regionId);
  try {
    const results = await searchAddresses(
      `${query.trim()} ${region.city}`,
      region.bbox,
      12
    );
    const fromOsm = results.map((r) => r.displayName.split(",")[0].trim()).filter(Boolean);
    return mergeAreas(getFlatAreasForRegion(regionId), fromOsm);
  } catch {
    const staticAreas = getFlatAreasForRegion(regionId);
    const q = query.toLowerCase();
    return staticAreas.filter((a) => a.toLowerCase().includes(q));
  }
}

function mergeAreas(staticList, dynamicList) {
  return [...new Set([...(staticList || []), ...(dynamicList || [])])].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
}
