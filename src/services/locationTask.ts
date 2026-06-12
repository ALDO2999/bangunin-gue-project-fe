/**
 * Definisi background location task (Expo TaskManager + expo-location, SDK 56).
 *
 * PENTING soal cara kerja background task:
 *   - TaskManager.defineTask HARUS dipanggil di top-level modul, dan modul ini
 *     HARUS di-import sangat awal saat app start (mis. di root layout) supaya
 *     task sudah terdaftar sebelum sistem operasi memanggilnya.
 *   - Background task berjalan di konteks JS terpisah dari pohon React. Ia TIDAK
 *     bisa memakai state/hook React secara langsung. Karena itu task hanya
 *     meneruskan lokasi ke sebuah handler yang didaftarkan lewat
 *     setLocationUpdateHandler(). Pemroses sebenarnya (TripTracker + alarm)
 *     dipasang oleh lapisan di atasnya.
 *
 * Lihat juga: src/services/permissions.ts (izin) dan src/core/TripTracker.ts (otak).
 */
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import type { LatLng } from "../core/geo";

/** Nama task background — dipakai untuk start/stop & cek status. */
export const LOCATION_TASK_NAME = "bangunin-gue-location-task";

/** Bentuk handler yang menerima pembacaan lokasi dari background task. */
export type LocationUpdateHandler = (coords: LatLng & {
  accuracy: number | null;
  timestamp: number;
}) => void;

// Handler aktif. Disimpan di module scope karena background task tidak bisa
// menyentuh state React. Default: no-op.
let activeHandler: LocationUpdateHandler | null = null;

/** Daftarkan handler yang akan menerima setiap pembacaan lokasi. */
export function setLocationUpdateHandler(handler: LocationUpdateHandler | null): void {
  activeHandler = handler;
}

interface LocationTaskData {
  locations: Location.LocationObject[];
}

// --- Definisi task (top-level, terdaftar saat modul di-import) ---
// Executor wajib mengembalikan Promise (async) sesuai tipe TaskManager SDK 56.
TaskManager.defineTask<LocationTaskData>(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    // Jangan crash background service; cukup abaikan pembacaan ini.
    return;
  }
  const locations = data?.locations;
  if (!locations || locations.length === 0) return;

  // Pakai pembacaan terbaru (terakhir di batch).
  const latest = locations[locations.length - 1];
  activeHandler?.({
    lat: latest.coords.latitude,
    lng: latest.coords.longitude,
    accuracy: latest.coords.accuracy ?? null,
    timestamp: latest.timestamp,
  });
});

/** Opsi untuk memulai pemantauan lokasi. */
export interface StartTrackingOptions {
  /** Judul notifikasi foreground service (wajib agar Android tidak membunuh app). */
  notificationTitle: string;
  /** Isi notifikasi foreground service. */
  notificationBody: string;
  /** Warna aksen notifikasi (mis. warna jalur KRL). Opsional. */
  notificationColor?: string;
}

/**
 * Mulai pemantauan lokasi background dengan foreground service.
 *
 * Akurasi diset High (cukup presisi untuk membangunkan, tanpa boros baterai
 * berlebihan seperti Highest). distanceInterval kecil agar update saat kereta
 * bergerak; timeInterval sebagai batas bawah.
 */
export async function startTracking(opts: StartTrackingOptions): Promise<void> {
  const already = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  if (already) return;

  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy: Location.Accuracy.High,
    timeInterval: 5000, // minimal 5 detik antar update
    distanceInterval: 50, // atau tiap 50 meter pergerakan
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: opts.notificationTitle,
      notificationBody: opts.notificationBody,
      notificationColor: opts.notificationColor,
    },
  });
}

/** Hentikan pemantauan lokasi background (mis. saat user menekan Stop). */
export async function stopTracking(): Promise<void> {
  const running = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  if (running) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }
}

/** Apakah pemantauan sedang berjalan? */
export function isTracking(): Promise<boolean> {
  return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
}
