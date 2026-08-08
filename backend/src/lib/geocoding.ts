/**
 * geocoding.ts — Nominatim geocoding + routing math utilities
 *
 * Uses OpenStreetMap Nominatim (free, no API key).
 * Per Nominatim usage policy:
 *   - Max 1 request/second (enforced via sleep between calls)
 *   - Descriptive User-Agent header required
 *
 * Functions:
 *   geocodeAddress()  — address → { lat, lng } | null
 *   haversineKm()     — great-circle distance between two lat/lng points
 *   nearestNeighbor() — greedy route order from a fixed origin
 */

import { env } from '../config/env';

const NOMINATIM_UA = 'RentalManagementSystem/1.0 (hackathon demo)';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

// ── Rate limiter — 1 req/s per Nominatim policy ───────────────────────────────

let lastGeocodedAt = 0;

async function respectRateLimit() {
  const now = Date.now();
  const elapsed = now - lastGeocodedAt;
  if (elapsed < 1100) {
    await new Promise((r) => setTimeout(r, 1100 - elapsed));
  }
  lastGeocodedAt = Date.now();
}

// ── Geocoding ─────────────────────────────────────────────────────────────────

export interface GeoCoords {
  lat: number;
  lng: number;
}

/**
 * Geocode an address to lat/lng using Nominatim.
 * Returns null on any error — callers must handle gracefully.
 */
export async function geocodeAddress(address: {
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}): Promise<GeoCoords | null> {
  try {
    await respectRateLimit();

    const q = [address.line1, address.city, address.state, address.postalCode, address.country]
      .filter(Boolean)
      .join(', ');

    const url = `${NOMINATIM_URL}?q=${encodeURIComponent(q)}&format=json&limit=1&addressdetails=0`;

    const res = await fetch(url, {
      headers: { 'User-Agent': NOMINATIM_UA },
    });

    if (!res.ok) return null;

    const data = await res.json() as Array<{ lat: string; lon: string }>;
    if (!data.length) return null;

    return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  } catch {
    return null;
  }
}

// ── Haversine distance ────────────────────────────────────────────────────────

const EARTH_RADIUS_KM = 6371;

/**
 * Haversine great-circle distance between two lat/lng points in kilometres.
 */
export function haversineKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Nearest-neighbour route ───────────────────────────────────────────────────

export interface RouteStop<T> {
  item: T;
  lat: number;
  lng: number;
}

export interface OrderedStop<T> {
  position: number;       // 1-indexed
  item: T;
  lat: number;
  lng: number;
  distanceFromPrevKm: number;  // km from previous stop (0 for first)
}

/**
 * Nearest-neighbour greedy routing algorithm.
 *
 * Starting from the store origin (env.STORE_LATITUDE/LONGITUDE),
 * repeatedly visits the closest unvisited stop.
 *
 * O(n²) — fine for dispatch-scale (< 100 stops per day).
 */
export function nearestNeighbor<T>(stops: RouteStop<T>[]): OrderedStop<T>[] {
  if (!stops.length) return [];

  const unvisited = [...stops];
  const ordered: OrderedStop<T>[] = [];
  let curLat = env.STORE_LATITUDE;
  let curLng = env.STORE_LONGITUDE;

  while (unvisited.length) {
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const d = haversineKm(curLat, curLng, unvisited[i].lat, unvisited[i].lng);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }

    const [next] = unvisited.splice(bestIdx, 1);
    ordered.push({
      position: ordered.length + 1,
      item: next.item,
      lat: next.lat,
      lng: next.lng,
      distanceFromPrevKm: parseFloat(bestDist.toFixed(2)),
    });

    curLat = next.lat;
    curLng = next.lng;
  }

  return ordered;
}
