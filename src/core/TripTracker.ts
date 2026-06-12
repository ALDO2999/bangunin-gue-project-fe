/**
 * TripTracker — otak pelacak perjalanan (stateful).
 *
 * Pemakaian: buat satu instance saat penumpang memulai perjalanan, lalu suapi
 * setiap pembacaan GPS lewat update(). Tracker mengembalikan status terkini dan
 * memberi tahu KAPAN alarm harus berbunyi (tepat sekali).
 *
 *   const tracker = new TripTracker({
 *     lineStations,            // array stasiun terurut (dengan koordinat)
 *     destIndex,               // index stasiun tujuan pada lineStations
 *     trigger: { mode: "stations", stationsBefore: 2 },
 *   });
 *
 *   const status = tracker.update({ lat, lng });
 *   if (status.shouldAlarm) { ...bunyikan alarm... }
 *
 * Tanggung jawab utama yang TIDAK ada di fungsi murni:
 *   1. Deteksi arah  — bandingkan jarak ke tujuan antar pembacaan. Hanya
 *      memicu saat penumpang MENDEKAT (jarak tren mengecil), supaya perjalanan
 *      arah berlawanan / sebelum berangkat tidak salah memicu.
 *   2. Anti-spam     — alarm hanya ditandai sekali (latch), tidak tiap update.
 */
import { type LatLng } from "./geo";
import {
  distanceToDestination,
  nearestStation,
  stationsRemaining,
  type Station,
} from "./position";
import { isTriggerMet, validateTrigger, type Trigger } from "./trigger";

export interface TripTrackerOptions {
  lineStations: Station[];
  destIndex: number;
  trigger: Trigger;
}

export interface TripStatus {
  nearestStation: Station | null;
  nearestIndex: number;
  distanceToNearestM: number;
  distanceToDestM: number;
  stationsRemaining: number;
  approaching: boolean;
  triggerMet: boolean;
  shouldAlarm: boolean;
}

export class TripTracker {
  readonly lineStations: Station[];
  readonly destIndex: number;
  readonly trigger: Trigger;

  private prevDistanceToDestM: number | null = null;
  private approaching = false;
  private alarmFired = false;

  // Berapa banyak pembacaan "mengecil" beruntun sebelum yakin arah maju.
  // Mencegah jitter GPS memicu false-positive arah.
  private readonly approachStreakNeeded = 2;
  private approachStreak = 0;

  constructor({ lineStations, destIndex, trigger }: TripTrackerOptions) {
    if (!Array.isArray(lineStations) || lineStations.length === 0) {
      throw new Error("lineStations kosong");
    }
    if (destIndex < 0 || destIndex >= lineStations.length) {
      throw new Error("destIndex di luar jangkauan jalur");
    }
    validateTrigger(trigger);

    this.lineStations = lineStations;
    this.destIndex = destIndex;
    this.trigger = trigger;
  }

  /**
   * Suapi satu pembacaan GPS. Mengembalikan status perjalanan terkini.
   */
  update(pos: LatLng): TripStatus {
    const near = nearestStation(pos, this.lineStations);
    const distToDest = distanceToDestination(pos, this.lineStations, this.destIndex);
    const remaining = stationsRemaining(near.index, this.destIndex);

    // --- Deteksi arah: apakah kita mendekat ke tujuan? ---
    if (this.prevDistanceToDestM != null) {
      if (distToDest < this.prevDistanceToDestM) {
        this.approachStreak++;
      } else {
        this.approachStreak = 0;
      }
      this.approaching = this.approachStreak >= this.approachStreakNeeded;
    }
    this.prevDistanceToDestM = distToDest;

    // --- Evaluasi trigger ---
    const triggerMet = isTriggerMet(this.trigger, {
      distanceToDestM: distToDest,
      stationsRemaining: remaining,
    });

    // Alarm hanya jika: ambang tercapai, sedang mendekat, dan belum pernah bunyi.
    const shouldAlarm = triggerMet && this.approaching && !this.alarmFired;
    if (shouldAlarm) this.alarmFired = true;

    return {
      nearestStation: near.station,
      nearestIndex: near.index,
      distanceToNearestM: near.distanceM,
      distanceToDestM: distToDest,
      stationsRemaining: remaining,
      approaching: this.approaching,
      triggerMet,
      shouldAlarm,
    };
  }

  /** Sudah pernah memicu alarm pada perjalanan ini? */
  hasFired(): boolean {
    return this.alarmFired;
  }

  /** Reset latch alarm (mis. setelah pengguna snooze). */
  resetAlarm(): void {
    this.alarmFired = false;
  }
}
