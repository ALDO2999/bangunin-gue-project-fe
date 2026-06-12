/**
 * Penentuan posisi penumpang pada sebuah jalur, dari pembacaan GPS.
 *
 * Diberikan posisi GPS + daftar stasiun terurut pada jalur, modul ini menjawab:
 *   - Stasiun mana yang TERDEKAT sekarang?
 *   - Berapa jarak ke stasiun tujuan?
 *   - Penumpang bergerak MENUJU tujuan atau MENJAUH? (penting karena stasiun yg
 *     sama dipakai dua arah berangkat/pulang)
 *
 * Semua fungsi murni. Arah perjalanan ditentukan oleh pemanggil (stateful)
 * dengan membandingkan jarak ke tujuan dari waktu ke waktu — lihat TripTracker.
 */
import { distanceMeters, type LatLng } from "./geo";

/** Stasiun dengan koordinat (subset dari data stasiun). */
export interface Station extends LatLng {
  id: string;
  name: string;
}

export interface NearestResult {
  index: number;
  station: Station | null;
  distanceM: number;
}

/**
 * Cari stasiun terdekat dari sebuah posisi GPS, di antara daftar stasiun jalur.
 */
export function nearestStation(pos: LatLng, lineStations: Station[]): NearestResult {
  let best: NearestResult = { index: -1, station: null, distanceM: Infinity };
  for (let i = 0; i < lineStations.length; i++) {
    const d = distanceMeters(pos, lineStations[i]);
    if (d < best.distanceM) {
      best = { index: i, station: lineStations[i], distanceM: d };
    }
  }
  return best;
}

/**
 * Jarak (meter) dari posisi GPS ke stasiun tujuan pada jalur.
 * Mengembalikan NaN jika destIndex tidak valid.
 */
export function distanceToDestination(
  pos: LatLng,
  lineStations: Station[],
  destIndex: number
): number {
  const dest = lineStations[destIndex];
  if (!dest) return NaN;
  return distanceMeters(pos, dest);
}

/**
 * Berapa banyak stasiun lagi (secara hitungan urutan) menuju tujuan,
 * berdasarkan stasiun terdekat saat ini.
 *
 * Catatan: ini hitungan berbasis index pada jalur, BUKAN deteksi
 * "sudah melewati peron". Cukup untuk fitur "bangunkan N stasiun sebelum".
 *
 * Mengembalikan jumlah stasiun tersisa (>=0), atau NaN bila tak valid.
 * Bernilai 0 berarti stasiun terdekat = stasiun tujuan.
 */
export function stationsRemaining(nearestIndex: number, destIndex: number): number {
  if (nearestIndex < 0 || destIndex < 0) return NaN;
  return Math.abs(destIndex - nearestIndex);
}
