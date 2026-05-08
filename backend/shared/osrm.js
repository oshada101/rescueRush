/**
 * OSRM Utility — real road-network ETA with Haversine fallback.
 * Coordinates follow GeoJSON order: [lng, lat].
 */

const OSRM_URL = process.env.OSRM_URL || 'http://localhost:5000';
const FETCH_TIMEOUT_MS = 2000;
const EARTH_RADIUS_M = 6371000;

/**
 * Haversine straight-line distance fallback.
 * @param {[number, number]} originCoords - [lng, lat]
 * @param {[number, number]} destCoords   - [lng, lat]
 * @returns {{ durationSeconds: null, distanceMeters: number }}
 */
export function haversineFallback(originCoords, destCoords) {
  const [lng1, lat1] = originCoords;
  const [lng2, lat2] = destCoords;

  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceMeters = EARTH_RADIUS_M * c;

  return { durationSeconds: null, distanceMeters };
}

/**
 * Get real road-network ETA from OSRM.
 * Throws if OSRM is unreachable or times out — callers must catch and use haversineFallback.
 * @param {[number, number]} originCoords - [lng, lat]
 * @param {[number, number]} destCoords   - [lng, lat]
 * @returns {Promise<{ durationSeconds: number, distanceMeters: number }>}
 */
export async function getETA(originCoords, destCoords) {
  const [lng1, lat1] = originCoords;
  const [lng2, lat2] = destCoords;

  const url = `${OSRM_URL}/route/v1/driving/${lng1},${lat1};${lng2},${lat2}?overview=false`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`OSRM returned HTTP ${response.status}`);
  }

  const data = await response.json();

  if (!data.routes || data.routes.length === 0) {
    throw new Error('OSRM returned no routes');
  }

  const route = data.routes[0];
  return {
    durationSeconds: route.duration,
    distanceMeters: route.distance,
  };
}
