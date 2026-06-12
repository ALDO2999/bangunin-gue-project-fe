/**
 * Evaluator kondisi alarm.
 *
 * Dua mode trigger (pengguna pilih salah satu saat mengatur perjalanan):
 *   - DISTANCE : "bangunkan saat jarak ke tujuan <= X km"
 *   - STATIONS : "bangunkan saat tinggal N stasiun sebelum tujuan"
 *
 * Fungsi di sini MURNI: mereka hanya mengevaluasi apakah ambang terpenuhi
 * pada satu pembacaan. Pencegahan alarm berbunyi berkali-kali, dan deteksi
 * arah, ditangani oleh TripTracker (stateful).
 */

export const TriggerMode = {
  DISTANCE: "distance",
  STATIONS: "stations",
} as const;

export type TriggerModeValue = (typeof TriggerMode)[keyof typeof TriggerMode];

export interface DistanceTrigger {
  mode: typeof TriggerMode.DISTANCE;
  thresholdKm: number;
}

export interface StationsTrigger {
  mode: typeof TriggerMode.STATIONS;
  stationsBefore: number;
}

export type Trigger = DistanceTrigger | StationsTrigger;

export interface TriggerReading {
  distanceToDestM: number;
  stationsRemaining: number;
}

/**
 * Apakah kondisi alarm terpenuhi untuk pembacaan saat ini?
 */
export function isTriggerMet(trigger: Trigger, reading: TriggerReading): boolean {
  switch (trigger.mode) {
    case TriggerMode.DISTANCE: {
      const thresholdM = trigger.thresholdKm * 1000;
      return reading.distanceToDestM <= thresholdM;
    }
    case TriggerMode.STATIONS: {
      // Alarm saat stasiun tersisa <= N (mis. N=2 -> bunyi saat tersisa 2,1,0)
      return reading.stationsRemaining <= trigger.stationsBefore;
    }
    default: {
      // Pengaman exhaustiveness: TypeScript akan menandai jika ada mode baru.
      const _exhaustive: never = trigger;
      throw new Error(`Mode trigger tidak dikenal: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

/** Validasi konfigurasi trigger; lempar error bila tidak masuk akal. */
export function validateTrigger(trigger: Trigger): true {
  if (!trigger || typeof trigger !== "object") {
    throw new Error("Trigger harus berupa objek");
  }
  if (trigger.mode === TriggerMode.DISTANCE) {
    if (!(trigger.thresholdKm > 0)) {
      throw new Error("thresholdKm harus > 0");
    }
  } else if (trigger.mode === TriggerMode.STATIONS) {
    if (!Number.isInteger(trigger.stationsBefore) || trigger.stationsBefore < 0) {
      throw new Error("stationsBefore harus bilangan bulat >= 0");
    }
  } else {
    throw new Error(`Mode trigger tidak dikenal: ${JSON.stringify(trigger)}`);
  }
  return true;
}
