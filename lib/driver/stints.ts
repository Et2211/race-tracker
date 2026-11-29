import type { Lap, Stint } from "@/lib/openf1/types";

const cache = new WeakMap<Stint[], { laps: Lap[]; aligned: Stint[] }>();

/**
 * OpenF1's stints with each new stint starting on the car's out-lap. OpenF1 isn't consistent: in
 * some races a stint after a stop starts on the in-lap, the lap that ends in the pit lane (2026
 * Australia, 31 of 31 matched stops; Monaco, 55 of 86), in others on the out-lap (Madrid, Las
 * Vegas: all). Its laps mark the out-lap (`is_pit_out_lap`) in every race, so a stint that
 * starts the lap before one moves to it, and the stint before it gets that lap. A driver's first
 * stint is left alone.
 *
 * Remembered per stints array, for as long as the laps array is the same one (live, both change
 * as the feed arrives).
 */
export function alignStints(stints: Stint[], laps: Lap[]): Stint[] {
  const known = cache.get(stints);
  if (known && known.laps === laps) return known.aligned;
  const outLaps = new Set(laps.filter((lap) => lap.is_pit_out_lap).map((lap) => `${lap.driver_number}:${lap.lap_number}`));
  const isOutLap = (driver: number, lap: number) => outLaps.has(`${driver}:${lap}`);
  const moved = new Map<string, number>(); // "driver:stint number" → the new first lap
  for (const stint of stints) {
    if (stint.stint_number <= 1 || stint.lap_start === null) continue;
    if (!isOutLap(stint.driver_number, stint.lap_start) && isOutLap(stint.driver_number, stint.lap_start + 1)) moved.set(`${stint.driver_number}:${stint.stint_number}`, stint.lap_start + 1);
  }
  const aligned = moved.size
    ? stints.map((stint) => {
        const start = moved.get(`${stint.driver_number}:${stint.stint_number}`);
        const nextStart = moved.get(`${stint.driver_number}:${stint.stint_number + 1}`);
        if (start === undefined && nextStart === undefined) return stint;
        return {
          ...stint,
          ...(start !== undefined ? { lap_start: start } : {}),
          // The in-lap goes back to the stint it was run on.
          ...(nextStart !== undefined && stint.lap_end !== null && stint.lap_end < nextStart - 1 ? { lap_end: nextStart - 1 } : {}),
        };
      })
    : stints;
  cache.set(stints, { laps, aligned });
  return aligned;
}
