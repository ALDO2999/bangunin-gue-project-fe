/**
 * Test simulasi perjalanan untuk logika inti TripTracker.
 *
 * Tidak memakai framework test — dijalankan via tsx (resolusi TS + ekstensi):
 *   npx tsx src/core/__tests__/simulate.test.ts
 *
 * Strategi: kita "menggerakkan" kereta dengan menginterpolasi titik GPS di
 * sepanjang urutan stasiun pada jalur, lalu menyuapi tiap titik ke TripTracker
 * dan memeriksa DI MANA alarm berbunyi.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { distanceMeters, type LatLng } from "../geo";
import { TripTracker } from "../TripTracker";
import { TriggerMode } from "../trigger";
import type { Station } from "../position";
import { createDataset, type Line } from "../../data/loader";

// Muat JSON sendiri lewat fs (Node ESM tidak meng-import JSON semudah Metro).
// Ini menjaga data/index.ts tetap bersih untuk bundler app.
const dataDir = join(dirname(fileURLToPath(import.meta.url)), "../../data");
const stationsRaw = JSON.parse(readFileSync(join(dataDir, "stations.json"), "utf8")) as {
  stations: Station[];
};
const linesRaw = JSON.parse(readFileSync(join(dataDir, "lines.json"), "utf8")) as {
  lines: Line[];
};
const { getLineStations, getStationIndexInLine } = createDataset(
  stationsRaw.stations,
  linesRaw.lines
);

// ---- mini test harness ----
let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = ""): void {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}  ${detail}`);
  }
}

/**
 * Hasilkan titik-titik GPS yang "bergerak" mengikuti urutan stasiun.
 */
function simulateRoute(stations: Station[], stepsPerLeg = 8): LatLng[] {
  const pts: LatLng[] = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    for (let s = 0; s < stepsPerLeg; s++) {
      const t = s / stepsPerLeg;
      pts.push({
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
      });
    }
  }
  pts.push({ lat: stations[stations.length - 1].lat, lng: stations[stations.length - 1].lng });
  return pts;
}

// =====================================================================
console.log("\n=== Test 1: Mode N STASIUN — Bogor → Manggarai, alarm 2 stasiun sebelum ===");
{
  const stops = getLineStations("bogor");
  const origIdx = getStationIndexInLine("bogor", "BOO");
  const destIdx = getStationIndexInLine("bogor", "MRI");
  console.log(`  Bogor index=${origIdx}, Manggarai index=${destIdx}`);

  const traveled = stops.slice(destIdx, origIdx + 1).reverse();
  const route = simulateRoute(traveled, 10);

  const tracker = new TripTracker({
    lineStations: stops,
    destIndex: destIdx,
    trigger: { mode: TriggerMode.STATIONS, stationsBefore: 2 },
  });

  let firedAt: { station: string; remaining: number } | null = null;
  for (const pos of route) {
    const st = tracker.update(pos);
    if (st.shouldAlarm && firedAt === null) {
      firedAt = { station: st.nearestStation!.name, remaining: st.stationsRemaining };
    }
  }

  check("alarm berbunyi", firedAt !== null, "(alarm tidak pernah bunyi!)");
  if (firedAt) {
    console.log(`    → alarm bunyi dekat: ${firedAt.station} (sisa ${firedAt.remaining} stasiun)`);
    check("alarm bunyi saat sisa <= 2 stasiun", firedAt.remaining <= 2, `(malah sisa ${firedAt.remaining})`);
  }
  check("alarm tidak bunyi dua kali (latch)", tracker.hasFired() === true);
}

// =====================================================================
console.log("\n=== Test 2: Mode JARAK — alarm saat <= 3 km dari Manggarai ===");
{
  const stops = getLineStations("bogor");
  const origIdx = getStationIndexInLine("bogor", "BOO");
  const destIdx = getStationIndexInLine("bogor", "MRI");
  const traveled = stops.slice(destIdx, origIdx + 1).reverse();
  const route = simulateRoute(traveled, 12);

  const tracker = new TripTracker({
    lineStations: stops,
    destIndex: destIdx,
    trigger: { mode: TriggerMode.DISTANCE, thresholdKm: 3 },
  });

  const dest = stops[destIdx];
  let firedDistM: number | null = null;
  for (const pos of route) {
    const st = tracker.update(pos);
    if (st.shouldAlarm && firedDistM === null) {
      firedDistM = distanceMeters(pos, dest);
    }
  }

  check("alarm berbunyi", firedDistM !== null, "(tidak pernah bunyi)");
  if (firedDistM !== null) {
    console.log(`    → alarm bunyi pada jarak ${(firedDistM / 1000).toFixed(2)} km dari tujuan`);
    check("alarm bunyi saat jarak <= 3 km", firedDistM <= 3000 + 1, `(jarak ${firedDistM}m)`);
    check("alarm tidak telat (>1km)", firedDistM > 1000, `(terlalu telat, ${firedDistM}m)`);
  }
}

// =====================================================================
console.log("\n=== Test 3: Arah BERLAWANAN — penumpang menjauh, alarm TIDAK boleh bunyi ===");
{
  const stops = getLineStations("bogor");
  const destIdx = getStationIndexInLine("bogor", "MRI");
  const origIdx = getStationIndexInLine("bogor", "BOO");

  const traveled = stops.slice(destIdx, origIdx + 1);
  const route = simulateRoute(traveled, 10);

  const tracker = new TripTracker({
    lineStations: stops,
    destIndex: destIdx,
    trigger: { mode: TriggerMode.STATIONS, stationsBefore: 2 },
  });

  let fired = false;
  for (const pos of route) {
    const st = tracker.update(pos);
    if (st.shouldAlarm) fired = true;
  }
  check("alarm TIDAK bunyi saat menjauh", fired === false, "(false positive: alarm bunyi padahal menjauh!)");
}

// =====================================================================
console.log("\n=== Test 4: Yogya → Solo Balapan, alarm 1 stasiun sebelum ===");
{
  const stops = getLineStations("yogya_solo");
  const origIdx = getStationIndexInLine("yogya_solo", "YK");
  const destIdx = getStationIndexInLine("yogya_solo", "SLO");
  const traveled = stops.slice(origIdx, destIdx + 1);
  const route = simulateRoute(traveled, 10);

  const tracker = new TripTracker({
    lineStations: stops,
    destIndex: destIdx,
    trigger: { mode: TriggerMode.STATIONS, stationsBefore: 1 },
  });

  let firedAt: { station: string; remaining: number } | null = null;
  for (const pos of route) {
    const st = tracker.update(pos);
    if (st.shouldAlarm && firedAt === null) {
      firedAt = { station: st.nearestStation!.name, remaining: st.stationsRemaining };
    }
  }
  check("alarm berbunyi", firedAt !== null);
  if (firedAt) {
    console.log(`    → alarm bunyi dekat: ${firedAt.station} (sisa ${firedAt.remaining})`);
    check("alarm bunyi saat sisa <= 1 stasiun", firedAt.remaining <= 1, `(sisa ${firedAt.remaining})`);
  }
}

// ---- ringkasan ----
console.log(`\n========================================`);
console.log(`HASIL: ${passed} lulus, ${failed} gagal`);
console.log(`========================================\n`);
process.exit(failed > 0 ? 1 : 0);
