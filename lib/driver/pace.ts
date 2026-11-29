import type { Lap, PitRow, RaceControl, Stint } from "@/lib/openf1/types";
import { deletedLaps, isDeleted } from "@/lib/timing/qualifying";

/**
 * A driver's race pace so far: every completed lap with what may have affected it, and per stint
 * the typical lap and how it changed as the tyres aged.
 *
 * Laps that don't show pace are kept but marked: lap 1 (standing start), the laps into and out of
 * the pits, laps run partly under a safety car, virtual safety car or red flag, and laps more than
 * 7 % slower than the driver's best so far (a problem, an incident, a spin). Only "clean" laps go
 * into a stint's typical lap and trend.
 */
export type PaceLap = {
  lap: number;
  /** Seconds. */
  time: number;
  /** Epoch ms when the lap ended. */
  end: number;
  stint: number | null;
  compound: string | null;
  /** Which lap of the set's life this was: 1 for a new set's first lap. */
  age: number | null;
  status: "clean" | "first" | "in" | "out" | "neutralised" | "slow";
  deleted: boolean;
};

export type StintPace = {
  stint: number;
  compound: string | null;
  fromLap: number;
  /** Last lap completed so far in this stint. */
  toLap: number;
  laps: number;
  cleanLaps: number;
  /** Median clean lap, seconds. */
  median: number | null;
  /** Least-squares change in clean lap time per lap of tyre age, s/lap; null with too few clean laps. */
  trend: number | null;
};

/** A lap this much slower than the driver's best so far is not a pace lap. */
const SLOW_RATIO = 1.07;
/** Fewest clean laps, and tyre-age span, for a trend to be shown. */
const MIN_TREND_LAPS = 5;
const MIN_TREND_SPAN = 4;

/** Stretches with the field neutralised: SC or VSC until the track goes green, red flag until the restart. */
export function neutralisedPeriods(raceControl: RaceControl[]): [number, number][] {
  const out: [number, number][] = [];
  let open: number | null = null;
  let red: number | null = null;
  for (const message of raceControl) {
    const at = Date.parse(message.date);
    if (message.category === "SafetyCar" && /^(VSC|SAFETY CAR) DEPLOYED/.test(message.message)) open ??= at;
    else if (open !== null && message.scope === "Track" && (message.flag === "CLEAR" || message.flag === "GREEN")) {
      out.push([open, at]);
      open = null;
    }
    if (message.flag === "RED" || message.message === "SESSION ABORTED") red ??= at;
    else if (red !== null && message.message === "SESSION STARTED") {
      out.push([red, at]);
      red = null;
    }
  }
  if (open !== null) out.push([open, Infinity]);
  if (red !== null) out.push([red, Infinity]);
  return out;
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const sorted = [...xs].sort((first, second) => first - second);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

function slope(points: { x: number; y: number }[]): number | null {
  if (points.length < MIN_TREND_LAPS) return null;
  const xs = points.map((point) => point.x);
  if (Math.max(...xs) - Math.min(...xs) < MIN_TREND_SPAN) return null;
  const mx = xs.reduce((total, value) => total + value, 0) / xs.length;
  const my = points.reduce((total, point) => total + point.y, 0) / points.length;
  let num = 0;
  let den = 0;
  for (const point of points) {
    num += (point.x - mx) * (point.y - my);
    den += (point.x - mx) ** 2;
  }
  return den ? num / den : null;
}

export function driverPace(laps: Lap[], stints: Stint[] | null, raceControl: RaceControl[], pits: PitRow[], neutral: [number, number][], driver: number, time: number): { laps: PaceLap[]; stints: StintPace[] } {
  const deleted = deletedLaps(raceControl.filter((message) => Date.parse(message.date) <= time));
  const mine = laps
    .filter((lap) => lap.driver_number === driver && lap.date_start && lap.lap_duration !== null && Date.parse(lap.date_start) + lap.lap_duration * 1000 <= time)
    .sort((first, second) => first.lap_number - second.lap_number);
  const pitLaps = new Set(pits.filter((pit) => pit.driver_number === driver && Date.parse(pit.date) <= time).map((pit) => pit.lap_number));
  const outLaps = new Set(mine.filter((lap) => lap.is_pit_out_lap).map((lap) => lap.lap_number));
  const myStints = (stints ?? []).filter((stint) => stint.driver_number === driver && stint.lap_start !== null).sort((first, second) => first.stint_number - second.stint_number);

  const best = Math.min(...mine.filter((lap) => lap.lap_number > 1).map((lap) => lap.lap_duration!));
  const paceLaps: PaceLap[] = mine.map((lap) => {
    const start = Date.parse(lap.date_start!);
    const end = start + lap.lap_duration! * 1000;
    // The stint the lap belongs to: the last one started by then (a stint's end isn't known until it ends).
    const stint = myStints.filter((stint) => stint.lap_start! <= lap.lap_number).at(-1) ?? null;
    const status: PaceLap["status"] =
      lap.lap_number === 1 ? "first" : pitLaps.has(lap.lap_number) || outLaps.has(lap.lap_number + 1) ? "in" : lap.is_pit_out_lap ? "out" : neutral.some(([from, to]) => start < to && end > from) ? "neutralised" : lap.lap_duration! > best * SLOW_RATIO ? "slow" : "clean";
    return {
      lap: lap.lap_number,
      time: lap.lap_duration!,
      end,
      stint: stint?.stint_number ?? null,
      compound: stint?.compound ?? null,
      age: stint && stint.tyre_age_at_start !== null ? stint.tyre_age_at_start + (lap.lap_number - stint.lap_start!) + 1 : null,
      status,
      deleted: isDeleted(lap, deleted),
    };
  });

  const stintPace: StintPace[] = [];
  for (const stint of myStints) {
    const inStint = paceLaps.filter((paceLap) => paceLap.stint === stint.stint_number);
    if (!inStint.length) continue;
    const clean = inStint.filter((paceLap) => paceLap.status === "clean");
    stintPace.push({
      stint: stint.stint_number,
      compound: stint.compound,
      fromLap: stint.lap_start!,
      toLap: inStint.at(-1)!.lap,
      laps: inStint.length,
      cleanLaps: clean.length,
      median: median(clean.map((paceLap) => paceLap.time)),
      trend: slope(clean.filter((paceLap) => paceLap.age !== null).map((paceLap) => ({ x: paceLap.age!, y: paceLap.time }))),
    });
  }
  return { laps: paceLaps, stints: stintPace };
}
