import type { Lap, PitRow, PositionRow, RaceControl, Stint } from "@/lib/openf1/types";
import type { SessionKind } from "@/lib/session/types";
import { tyreState, type TyreState } from "@/lib/timing/battles";
import { deletedLaps, isDeleted } from "@/lib/timing/qualifying";
import type { Pass } from "./passes";

/**
 * One driver's session so far, at replay time `t`. Nothing after `t` is used: laps count once
 * finished, pit stops and messages once posted, tyres only for stints already started.
 */
export type DriverSummary = {
  /** Races: place at lights out and now. */
  grid: number | null;
  position: number | null;
  lapsDone: number;
  bestLap: { time: number; lap: number } | null;
  /** Laps whose time race control deleted (track limits and the like), so far. */
  deletedLaps: number;
  /** Best speed-trap reading so far, and where it ranks among everyone's best so far. */
  trap: { speed: number; lap: number; rank: number; of: number } | null;
  pitStops: PitStop[];
  tyre: TyreState | null;
  passes: { made: Pass[]; lost: Pass[] };
  messages: DriverMessage[];
};

export type PitStop = {
  lap: number;
  t: number;
  /** Seconds in the pit lane. */
  lane: number | null;
  /** Seconds stationary; null when OpenF1 has none (before the 2024 US GP, or not published yet live). */
  stationary: number | null;
  from: string | null;
  to: string | null;
};

export type DriverMessage = { t: number; lap: number | null; text: string; kind: "penalty" | "investigation" | "no action" | "deleted" | "other" };

const CARS = /\bCARS? ((?:\d+ \([A-Z]{3}\)(?:, | AND )?)+)/g;

/** Car numbers a race-control message names, from its text and its driver field. Blue flags are left out. */
export function carsNamed(row: RaceControl): number[] {
  if (row.flag === "BLUE") return [];
  const out = new Set<number>();
  if (row.driver_number !== null) out.add(row.driver_number);
  for (const carsMatch of row.message.matchAll(CARS)) for (const match of carsMatch[1].matchAll(/(\d+) \(/g)) out.add(Number(match[1]));
  return [...out];
}

function messageKind(text: string): DriverMessage["kind"] {
  if (/NO FURTHER (ACTION|INVESTIGATION)/.test(text)) return "no action";
  if (/PENALTY|REPRIMAND|DISQUALIFIED|BLACK AND (WHITE|ORANGE) FLAG|DRIVE THROUGH|STOP AND GO/.test(text)) return "penalty";
  if (/DELETED/.test(text)) return "deleted";
  if (/INVESTIGAT|NOTED|SUMMONED|REVIEW/.test(text)) return "investigation";
  return "other";
}

export type SummaryInput = {
  kind: SessionKind;
  laps: Lap[];
  raceControl: RaceControl[];
  positions: PositionRow[];
  pits: PitRow[];
  stints: Stint[] | null;
  /** All passes of the session (see `passes`); only those up to `t` are used. */
  passes: Pass[];
  /** Lights out (races) or session start. */
  start: number;
  live: boolean;
};

/** The lap `driver` was on at time `t` (the last one started), or null before their first. */
export function lapAt(laps: Lap[], driver: number, time: number): number | null {
  let out: number | null = null;
  for (const lap of laps) if (lap.driver_number === driver && lap.date_start && Date.parse(lap.date_start) <= time && (out === null || lap.lap_number > out)) out = lap.lap_number;
  return out;
}

const lapEnd = (lap: Lap) => (lap.date_start && lap.lap_duration !== null ? Date.parse(lap.date_start) + lap.lap_duration * 1000 : Infinity);

function positionAt(positions: PositionRow[], driver: number, time: number): number | null {
  let out: number | null = null;
  for (const position of positions) {
    if (Date.parse(position.date) > time) break;
    if (position.driver_number === driver) out = position.position;
  }
  return out;
}

export function driverSummary(input: SummaryInput, driver: number, time: number): DriverSummary {
  const { kind, laps, raceControl, positions, pits, stints } = input;
  const race = kind === "race";
  const rc = raceControl.filter((message) => Date.parse(message.date) <= time);
  const deleted = deletedLaps(rc);
  const done = laps.filter((lap) => lapEnd(lap) <= time);
  const mine = done.filter((lap) => lap.driver_number === driver);

  let bestLap: DriverSummary["bestLap"] = null;
  let deletedCount = 0;
  for (const lap of mine) {
    if (isDeleted(lap, deleted)) {
      deletedCount++;
      continue;
    }
    // Lap 1 of a race starts from the grid, and pit laps are not representative, but they still count as laps; only deleted ones don't.
    if (lap.lap_duration !== null && (!bestLap || lap.lap_duration < bestLap.time)) bestLap = { time: lap.lap_duration, lap: lap.lap_number };
  }

  // Speed trap: best reading per driver so far.
  const trapBest = new Map<number, { speed: number; lap: number }>();
  for (const lap of done) {
    if (lap.st_speed === null || lap.st_speed === undefined) continue;
    const cur = trapBest.get(lap.driver_number);
    if (!cur || lap.st_speed > cur.speed) trapBest.set(lap.driver_number, { speed: lap.st_speed, lap: lap.lap_number });
  }
  const myTrap = trapBest.get(driver);
  const trap = myTrap ? { ...myTrap, rank: 1 + [...trapBest.values()].filter((best) => best.speed > myTrap.speed).length, of: trapBest.size } : null;

  const lapsDone = mine.reduce((total, lap) => Math.max(total, lap.lap_number), 0);
  const currentLap = lapsDone + 1;
  const myStints = stints ? stints.filter((stint) => stint.driver_number === driver && stint.lap_start !== null && stint.lap_start <= currentLap) : [];
  const compoundFor = (lap: number) => myStints.filter((stint) => stint.lap_start! <= lap).sort((first, second) => second.stint_number - first.stint_number)[0]?.compound ?? null;

  const pitStops: PitStop[] = pits
    .filter((pit) => pit.driver_number === driver && Date.parse(pit.date) <= time)
    .map((pit) => ({
      lap: pit.lap_number,
      t: Date.parse(pit.date),
      lane: pit.lane_duration,
      stationary: pit.stop_duration ?? null,
      from: compoundFor(pit.lap_number),
      // The new set's stint starts on the next lap; it is known once that stint has started.
      to: myStints.some((stint) => stint.lap_start === pit.lap_number + 1) ? compoundFor(pit.lap_number + 1) : null,
    }));

  const passesSoFar = input.passes.filter((pass) => pass.t <= time);
  const messages: DriverMessage[] = rc
    .filter((message) => carsNamed(message).includes(driver))
    .map((message) => ({ t: Date.parse(message.date), lap: message.lap_number, text: message.message, kind: messageKind(message.message) }))
    .reverse();

  return {
    grid: race ? positionAt(positions, driver, input.start) : null,
    position: positionAt(positions, driver, time),
    lapsDone,
    bestLap,
    deletedLaps: deletedCount,
    trap,
    pitStops,
    tyre: stints && time >= input.start ? tyreState(stints, driver, currentLap) : null,
    passes: race ? { made: passesSoFar.filter((pass) => pass.by === driver), lost: passesSoFar.filter((pass) => pass.of === driver) } : { made: [], lost: [] },
    messages,
  };
}
