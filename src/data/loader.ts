/**
 * Logika murni loader data stasiun & jalur — TANPA import JSON.
 *
 * Dipisah dari index.ts supaya bisa dipakai di dua lingkungan:
 *   - App (Metro/Expo): index.ts meng-import JSON lalu memanggil createDataset().
 *   - Test (Node): test membaca JSON sendiri (fs) lalu memanggil createDataset().
 *
 * Dengan begitu mekanisme import JSON (yang beda antara Metro & Node ESM)
 * tidak mencemari logika.
 */
import type { Station } from "../core/position";

export interface Line {
  id: string;
  name: string;
  color: string;
  /** Urutan kode stasiun (mengacu ke stations), dari ujung ke ujung. */
  stations: string[];
}

export interface Dataset {
  STATIONS: Station[];
  LINES: Line[];
  getStation(id: string): Station | null;
  getLineById(lineId: string): Line | null;
  getLineStations(lineId: string): Station[];
  getStationIndexInLine(lineId: string, stationId: string): number;
}

/**
 * Bangun dataset siap pakai dari array stasiun & jalur mentah.
 */
export function createDataset(stations: Station[], lines: Line[]): Dataset {
  const stationById: Record<string, Station> = stations.reduce(
    (acc, s) => {
      acc[s.id] = s;
      return acc;
    },
    {} as Record<string, Station>
  );

  const getStation = (id: string): Station | null => stationById[id] ?? null;

  const getLineById = (lineId: string): Line | null =>
    lines.find((l) => l.id === lineId) ?? null;

  const getLineStations = (lineId: string): Station[] => {
    const line = getLineById(lineId);
    if (!line) return [];
    return line.stations
      .map((sid) => stationById[sid])
      .filter((s): s is Station => Boolean(s));
  };

  const getStationIndexInLine = (lineId: string, stationId: string): number => {
    const line = getLineById(lineId);
    if (!line) return -1;
    return line.stations.indexOf(stationId);
  };

  return {
    STATIONS: stations,
    LINES: lines,
    getStation,
    getLineById,
    getLineStations,
    getStationIndexInLine,
  };
}
