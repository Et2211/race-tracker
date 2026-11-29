import type { Driver, PitRow, RaceControl, Stint } from "@/lib/openf1/types";
import type { RaceRow } from "@/lib/timing/race";
import { driverStints, pitOfStint, redFlagTimes, stintRowsOf, type StrategyDigest, type StrategyDriver } from "@/lib/season/strategy";

export type StrategyAtInput = {
  sessionKey: number;
  drivers: Driver[];
  /** The running order at the moment, from the race table. */
  rows: RaceRow[];
  /** Cars out of the race by now. */
  retired: number[];
  stints: Stint[];
  pits: PitRow[];
  raceControl: RaceControl[];
  /** The race distance when known (a replay); null live. */
  totalLaps: number | null;
  beforeStart: boolean;
  time: number;
};

/**
 * Every driver's tyre strategy so far, at one moment of a race: the running order from the top,
 * each car's stints up to the lap it is on (its last lap, once out). A new stint shows once its
 * pit visit is over, so a replay never shows a stop before it happens; tyres fitted under a red
 * flag are marked as in the season analysis. Before lights out, nothing.
 *
 * In the result, `finish` is the current position and `laps` the lap each car is on; `laps` of the
 * whole is the race distance, or (live) the leader's lap.
 */
export function strategyAt(input: StrategyAtInput): StrategyDigest {
  const byNumber = new Map(input.drivers.map((driver) => [driver.driver_number, driver]));
  const redFlags = redFlagTimes(input.raceControl.filter((message) => Date.parse(message.date) <= input.time));
  const out = new Set(input.retired);
  const entries = input.rows.flatMap((row): StrategyDriver[] => {
    const driver = byNumber.get(row.driver);
    if (!driver) return [];
    const completed = row.lapNumber ?? 0;
    const retired = out.has(row.driver);
    const onLap = input.beforeStart ? 0 : retired ? completed : Math.min(completed + 1, input.totalLaps ?? Infinity);
    const rows = stintRowsOf(row.driver, input.stints);
    // A later stint counts once its car has left the pit lane, or (no pit row matched) once its first lap has come.
    const upcoming = rows.findIndex((stint, index) => {
      if (index === 0) return false;
      const pit = pitOfStint(row.driver, stint, input.pits);
      return pit ? Date.parse(pit.date) > input.time : stint.lap_start! > onLap;
    });
    const visible = upcoming === -1 ? rows : rows.slice(0, upcoming);
    return [
      {
        number: row.driver,
        code: driver.name_acronym,
        team: driver.team_name ?? "",
        colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
        finish: retired ? null : row.position,
        status: retired ? "retired" : "finished",
        laps: onLap,
        stints: onLap > 0 ? driverStints(row.driver, onLap, visible, input.pits, redFlags) : [],
      },
    ];
  });
  entries.sort((first, second) => (first.finish ?? Infinity) - (second.finish ?? Infinity) || (second.laps ?? 0) - (first.laps ?? 0));
  return { version: 5, sessionKey: input.sessionKey, laps: input.totalLaps ?? Math.max(0, ...entries.map((entry) => entry.laps ?? 0)), drivers: entries };
}
