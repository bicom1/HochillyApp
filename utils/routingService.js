/**
 * Driving route + ETA via OSRM (OpenStreetMap, no API key).
 */
export async function getDrivingRoute(origin, destination) {
  if (!origin?.latitude || !destination?.latitude) return null;

  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}` +
      `?overview=full&geometries=geojson`;

    const res = await fetch(url);
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route) return null;

    const coords = route.geometry.coordinates.map(([lon, lat]) => ({
      latitude: lat,
      longitude: lon,
    }));

    return {
      coords,
      durationSeconds: route.duration || 0,
      durationMinutes: Math.max(1, Math.ceil((route.duration || 0) / 60)),
      distanceKm: ((route.distance || 0) / 1000).toFixed(1),
    };
  } catch (e) {
    console.warn("OSRM route failed:", e.message);
    return null;
  }
}

export function haversineKm(a, b) {
  if (!a?.latitude || !b?.latitude) return null;
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/** Fallback ETA when OSRM unavailable (~25 km/h city traffic). */
export function estimateMinutesFromDistanceKm(km) {
  if (!km || km <= 0) return null;
  return Math.max(3, Math.ceil((km / 25) * 60));
}
