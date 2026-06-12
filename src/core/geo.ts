/**
 * Utilitas geometri GPS — murni fungsi, tanpa ketergantungan platform.
 * Semua perhitungan jarak memakai Haversine (jarak garis lurus di permukaan bumi).
 *
 * Untuk tujuan "membangunkan penumpang", jarak garis lurus sudah lebih dari
 * cukup; kita tidak butuh jarak menyusur rel.
 */

/** Titik koordinat geografis. */
export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_M = 6371000; // radius rata-rata bumi dalam meter

const toRad = (deg: number): number => (deg * Math.PI) / 180;

/**
 * Jarak Haversine antara dua titik koordinat, dalam METER.
 */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Sama seperti distanceMeters, tapi dalam KILOMETER. */
export function distanceKm(a: LatLng, b: LatLng): number {
  return distanceMeters(a, b) / 1000;
}
