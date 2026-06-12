/**
 * Pengelolaan izin lokasi (Expo SDK 56).
 *
 * Alur izin lokasi background di Android itu BERTAHAP:
 *   1. Minta izin foreground dulu (ACCESS_FINE/COARSE_LOCATION).
 *   2. Baru minta izin background (ACCESS_BACKGROUND_LOCATION) — Android
 *      mengharuskan foreground sudah diberikan lebih dulu.
 *
 * Catatan: izin background WAJIB untuk app ini, karena kita perlu memantau
 * GPS saat layar terkunci / app diminimize (penumpang tidur).
 */
import * as Location from "expo-location";

export interface LocationPermissionState {
  /** Izin saat app dibuka (foreground) sudah diberikan? */
  foregroundGranted: boolean;
  /** Izin background (layar terkunci) sudah diberikan? */
  backgroundGranted: boolean;
  /** Masih boleh menampilkan dialog izin lagi? (false = user pilih "jangan tanya lagi") */
  canAskAgain: boolean;
}

/** Cek status izin tanpa menampilkan dialog apa pun. */
export async function getLocationPermissionState(): Promise<LocationPermissionState> {
  const fg = await Location.getForegroundPermissionsAsync();
  const bg = await Location.getBackgroundPermissionsAsync();
  return {
    foregroundGranted: fg.granted,
    backgroundGranted: bg.granted,
    canAskAgain: fg.canAskAgain && bg.canAskAgain,
  };
}

/**
 * Minta izin lokasi penuh (foreground lalu background) secara bertahap.
 *
 * Mengembalikan state akhir. Pemanggil sebaiknya memeriksa
 * `backgroundGranted` — jika false, fitur inti tidak akan bekerja saat
 * layar terkunci, dan UI perlu menjelaskan ini ke pengguna.
 */
export async function requestLocationPermissions(): Promise<LocationPermissionState> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) {
    return {
      foregroundGranted: false,
      backgroundGranted: false,
      canAskAgain: fg.canAskAgain,
    };
  }

  // Foreground sudah diberikan -> sekarang minta background.
  const bg = await Location.requestBackgroundPermissionsAsync();
  return {
    foregroundGranted: true,
    backgroundGranted: bg.granted,
    canAskAgain: bg.canAskAgain,
  };
}
