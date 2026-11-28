import type { Lap, RaceControl } from "@/lib/openf1/types";
import { floorIndex } from "@/lib/session/telemetry";
import { deletedLaps, isDeleted } from "@/lib/timing/qualifying";
import { timeAtDistance, type LapTrace, type OfficialLap } from "./lap-trace";

/** A completed lap someone could pick to compare. */
export type LapOption = {
  driver: number;
  lap: number;
  time: number;
  sectors: [number | null, number | null, number | null];
  start: number;
  deleted: boolean;
  /** Why the lap is not a normal flying lap, if it isn't. */
  note: "first" | "out" | "in" | null;
};

/** Every lap finished by `t` with a time, per driver, oldest first. */
export function lapOptions(laps: Lap[], raceControl: RaceControl[], time: number): LapOption[] {
  const deleted = deletedLaps(raceControl.filter((message) => Date.parse(message.date) <= time));
  const outLap = new Set(laps.filter((lap) => lap.is_pit_out_lap).map((lap) => `${lap.driver_number}:${lap.lap_number}`));
  return laps
    .filter((lap) => lap.date_start && lap.lap_duration !== null && Date.parse(lap.date_start) + lap.lap_duration * 1000 <= time)
    .map((lap) => ({
      driver: lap.driver_number,
      lap: lap.lap_number,
      time: lap.lap_duration!,
      sectors: [lap.duration_sector_1, lap.duration_sector_2, lap.duration_sector_3] as LapOption["sectors"],
      start: Date.parse(lap.date_start!),
      deleted: isDeleted(lap, deleted),
      note: lap.lap_number === 1 ? ("first" as const) : lap.is_pit_out_lap ? ("out" as const) : outLap.has(`${lap.driver_number}:${lap.lap_number + 1}`) ? ("in" as const) : null,
    }))
    .sort((first, second) => first.driver - second.driver || first.lap - second.lap);
}

/** The fastest lap that counts (not deleted, not lap 1 or a pit lap), or null. */
export function bestOption(options: LapOption[], driver?: number): LapOption | null {
  let best: LapOption | null = null;
  for (const option of options) {
    if ((driver !== undefined && option.driver !== driver) || option.deleted || option.note) continue;
    if (!best || option.time < best.time) best = option;
  }
  return best;
}

export const officialOf = (option: LapOption): OfficialLap => ({ lapMs: option.time * 1000, sector1Ms: option.sectors[0] !== null ? option.sectors[0] * 1000 : null, sector2Ms: option.sectors[1] !== null ? option.sectors[1] * 1000 : null });

/** A channel's value at distance `d` metres: interpolated for speed and throttle, the last sample for brake and gear. */
export function valueAt(lap: LapTrace, channel: "speed" | "throttle" | "brake" | "gear", distance: number): number {
  const index = Math.max(0, floorIndex(lap.d, distance));
  const before = lap[channel][index];
  if (channel === "brake" || channel === "gear" || index >= lap.d.length - 1) return before;
  const fraction = (distance - lap.d[index]) / (lap.d[index + 1] - lap.d[index] || 1);
  return before + Math.max(0, Math.min(1, fraction)) * (lap[channel][index + 1] - before);
}

/**
 * How far ahead lap A is of lap B at each distance, seconds (positive: A got there sooner).
 * Sampled every `step` metres over the shorter of the two laps, then averaged over `smooth`
 * metres either side: placing samples along the lap jitters by a few hundredths of a second,
 * below the ~0.1 s the gap is good to anyway. The ends are left exact (both laps start level and
 * end at their official times).
 */
export function deltaTrace(traceA: LapTrace, traceB: LapTrace, step = 10, smooth = 25): { d: number[]; delta: number[] } {
  const end = Math.min(traceA.length, traceB.length);
  const distances: number[] = [];
  const raw: number[] = [];
  for (let index = 0; index <= end; index += step) {
    distances.push(index);
    raw.push((timeAtDistance(traceB, index) - timeAtDistance(traceA, index)) / 1000);
  }
  const halfWindow = Math.round(smooth / step);
  const delta = raw.map((value, index) => {
    const from = Math.max(0, index - halfWindow);
    const to = Math.min(raw.length - 1, index + halfWindow);
    const reach = Math.min(index - from, to - index);
    let sum = 0;
    for (let inner = index - reach; inner <= index + reach; inner++) sum += raw[inner];
    return sum / (2 * reach + 1);
  });
  return { d: distances, delta };
}

export function topAndMinSpeed(lap: LapTrace): { top: number; min: number } {
  let top = -Infinity;
  let min = Infinity;
  for (const value of lap.speed) {
    top = Math.max(top, value);
    min = Math.min(min, value);
  }
  return { top, min };
}
