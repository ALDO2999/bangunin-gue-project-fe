/**
 * Validasi konsistensi data stasiun & jalur KRL.
 * Jalankan: `node validate.mjs` dari folder fe/src/data
 *
 * Mengecek:
 *   1. Duplikat id stasiun di stations.json
 *   2. Referensi station_id di lines.json yang tidak ada di stations.json
 *   3. Stasiun master yang tidak dipakai jalur manapun (peringatan, bukan error)
 *   4. Koordinat di luar rentang wajar Indonesia (kemungkinan typo)
 *
 * Exit code != 0 jika ada error fatal (cocok untuk CI).
 */
import stationsRaw from "./stations.json" with { type: "json" };
import linesRaw from "./lines.json" with { type: "json" };

const stations = stationsRaw.stations;
const lines = linesRaw.lines;

let errors = 0;
let warnings = 0;
const ids = new Set(stations.map((s) => s.id));

// 1. Duplikat id
const seen = new Set();
for (const s of stations) {
  if (seen.has(s.id)) {
    console.error(`ERROR: id stasiun duplikat -> ${s.id}`);
    errors++;
  }
  seen.add(s.id);
}

// 2. Referensi hilang
for (const line of lines) {
  for (const sid of line.stations) {
    if (!ids.has(sid)) {
      console.error(`ERROR: jalur "${line.id}" mengacu stasiun tidak dikenal -> ${sid}`);
      errors++;
    }
  }
}

// 3. Stasiun tak terpakai (warning)
const used = new Set();
for (const line of lines) for (const sid of line.stations) used.add(sid);
for (const id of ids) {
  if (!used.has(id)) {
    console.warn(`WARNING: stasiun "${id}" tidak dipakai jalur manapun`);
    warnings++;
  }
}

// 4. Koordinat di luar rentang wajar Indonesia
//    Lintang Indonesia kira-kira -11..6, Bujur 95..141
for (const s of stations) {
  if (s.lat < -11 || s.lat > 6 || s.lng < 95 || s.lng > 141) {
    console.error(`ERROR: koordinat "${s.id}" di luar rentang Indonesia (${s.lat}, ${s.lng})`);
    errors++;
  }
}

console.log(
  `\nSelesai. ${ids.size} stasiun, ${lines.length} jalur. ` +
    `${errors} error, ${warnings} warning.`
);

process.exit(errors > 0 ? 1 : 0);
