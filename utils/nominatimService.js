/**
 * OpenStreetMap Nominatim — geocoding & search (English results)
 * @see https://operations.osmfoundation.org/policies/nominatim/
 */
const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";
const USER_AGENT = "HouseOfChilly/1.0 (delivery-app)";

const headers = {
  Accept: "application/json",
  "User-Agent": USER_AGENT,
  "Accept-Language": "en",
};

const buildViewbox = (bbox) =>
  `${bbox.minLon},${bbox.maxLat},${bbox.maxLon},${bbox.minLat}`;

const mapResult = (item) => ({
  id: String(item.place_id),
  displayName: item.display_name,
  latitude: parseFloat(item.lat),
  longitude: parseFloat(item.lon),
  city:
    item.address?.city ||
    item.address?.town ||
    item.address?.state_district ||
    item.address?.county ||
    "",
  area:
    item.address?.suburb ||
    item.address?.neighbourhood ||
    item.address?.quarter ||
    item.address?.residential ||
    "",
  street: [item.address?.road, item.address?.house_number]
    .filter(Boolean)
    .join(" "),
});

const fetchSearch = async (params) => {
  const res = await fetch(`${NOMINATIM_BASE}/search?${params}`, { headers });
  if (!res.ok) throw new Error("Address search failed");
  const data = await res.json();
  return (data || []).map(mapResult);
};

export const searchAddresses = async (query, regionBbox, limit = 8) => {
  if (!query?.trim() || query.trim().length < 2) return [];

  const baseParams = {
    q: query.trim(),
    format: "json",
    addressdetails: "1",
    countrycodes: "pk",
    limit: String(limit),
    "accept-language": "en",
  };

  const params = new URLSearchParams(baseParams);

  if (regionBbox) {
    params.set("viewbox", buildViewbox(regionBbox));
    params.set("bounded", "1");
  }

  let results = await fetchSearch(params);

  // If region-bounded search is empty, retry without bounding so users still get results
  if (results.length === 0 && regionBbox) {
    const wide = new URLSearchParams(baseParams);
    results = await fetchSearch(wide);
  }

  return results;
};

export const reverseGeocode = async (latitude, longitude) => {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    format: "json",
    addressdetails: "1",
    "accept-language": "en",
  });

  const res = await fetch(`${NOMINATIM_BASE}/reverse?${params}`, { headers });
  if (!res.ok) throw new Error("Reverse geocode failed");

  const item = await res.json();
  if (!item?.lat) return null;

  return mapResult(item);
};
