/**
 * Entry data stasiun & jalur KRL untuk aplikasi (Metro/Expo).
 *
 * Meng-import JSON yang di-bundle lalu membangun dataset lewat createDataset().
 * Metro menangani import JSON secara otomatis. Untuk test di Node, jangan impor
 * file ini — gunakan loader.ts + baca JSON sendiri (lihat __tests__).
 *
 * Contoh pakai di app:
 *   import { LINES, getLineById, getLineStations } from "@/data";
 */
import stationsRaw from "./stations.json";
import linesRaw from "./lines.json";
import type { Station } from "../core/position";
import { createDataset, type Line } from "./loader";

const dataset = createDataset(
  stationsRaw.stations as Station[],
  linesRaw.lines as Line[]
);

export const STATIONS = dataset.STATIONS;
export const LINES = dataset.LINES;
export const getStation = dataset.getStation;
export const getLineById = dataset.getLineById;
export const getLineStations = dataset.getLineStations;
export const getStationIndexInLine = dataset.getStationIndexInLine;

export type { Line };
