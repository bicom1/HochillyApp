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

/**
 * Search sectors / places in a region (English Nominatim + static list).
 * Returns { labels: string[], places: Map<label, {lat,lng,street,area}> }
 */
export async function searchAreasInRegion(regionId, query) {
  const staticAreas = getFlatAreasForRegion(regionId);

  if (!query?.trim() || query.trim().length < 2) {
    const labels = await getDynamicAreasForRegion(regionId);
    return { labels, places: new Map() };
  }

  const region = getRegionById(regionId);
  const q = query.trim().toLowerCase();
  const localMatches = staticAreas.filter((a) => a.toLowerCase().includes(q));

  try {
    const results = await searchAddresses(
      `${query.trim()}, ${region.city}, Pakistan`,
      region.bbox,
      12
    );

    const places = new Map();
    const fromOsm = [];

    for (const r of results) {
      const label =
        r.area ||
        r.street ||
        r.displayName.split(",")[0].trim() ||
        r.displayName;
      if (!label) continue;
      const short = label.length > 70 ? `${label.slice(0, 70)}…` : label;
      fromOsm.push(short);
      places.set(short, {
        latitude: r.latitude,
        longitude: r.longitude,
        street: r.street || "",
        area: r.area || short,
        displayName: r.displayName,
      });
    }

    return {
      labels: mergeAreas(localMatches, fromOsm),
      places,
    };
  } catch {
    return { labels: localMatches, places: new Map() };
  }
}

function mergeAreas(staticList, dynamicList) {
  return [...new Set([...(staticList || []), ...(dynamicList || [])])].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
}
