import type { Driver, PitRow, RaceControl, SessionResult, Stint } from "@/lib/openf1/types";
import { median } from "./car-pace";

/**
 * Tyre strategy in a race: every driver's stints, lap by lap, from OpenF1's stints. A stint runs
 * from its first lap to its last; a last stint OpenF1 leaves open runs to the driver's final lap.
 * Drivers are in finishing order, then those who didn't finish by laps completed.
 *
 * A tyre change while the race is stopped under a red flag (cars wait in the pit lane, and teams
 * may change tyres) starts a stint too, but isn't a pit stop: it's marked, shown with a "/" in a
 * strategy ("M–H–S/S"), and left out of the stops.
 */
export type StrategyStint = { compound: string | null; from: number; to: number; ageAtStart: number | null; redFlag: boolean };

export type StrategyDriver = {
  number: number;
  code: string;
  team: string;
  colour: string;
  finish: number | null;
  status: "finished" | "retired" | "did not start" | "disqualified";
  laps: number | null;
  stints: StrategyStint[];
};

export type StrategyDigest = { version: 4; sessionKey: number; /** The winner's laps: the race distance. */ laps: number; drivers: StrategyDriver[] };

const statusOf = (result: SessionResult): StrategyDriver["status"] =>
  result.dsq ? "disqualified" : result.dns ? "did not start" : result.dnf || result.position === null ? "retired" : "finished";

/** A car waiting out a red flag spends minutes in the pit lane; a pit stop, well under one. */
const RED_FLAG_LANE_MS = 120_000;
/** The flag comes first and the cars drive in after it: up to most of a lap at reduced speed. */
const RED_FLAG_LEAD_MS = 5 * 60_000;

/**
 * Whether a pit visit was waiting out a red flag: over two minutes in the pit lane, with a "RED
 * FLAG" shown up to five minutes before the car came in, or while it was there. A pit row's date
 * is when the car left the lane (checked on Monaco 2026: lane 2154.1 s, left 15:12:12, red flag
 * 14:35:07).
 */
function underRedFlag(pit: PitRow, redFlags: number[]): boolean {
  const lane = (pit.lane_duration ?? 0) * 1000;
  if (lane < RED_FLAG_LANE_MS) return false;
  const left = Date.parse(pit.date);
  const entered = left - lane;
  return redFlags.some((flag) => flag >= entered - RED_FLAG_LEAD_MS && flag <= left);
}

/** Times of every "RED FLAG" message. */
export const redFlagTimes = (raceControl: RaceControl[]) => raceControl.filter((message) => /^RED FLAG\b/.test(message.message)).map((message) => Date.parse(message.date));

/**
 * One driver's stints from OpenF1's rows (sorted by stint number, each with a first lap), cut at
 * `laps` (their last lap; null when not known). A stint OpenF1 leaves open runs to the next one's
 * start, or to `laps`.
 */
export function driverStints(driver: number, laps: number | null, mine: Stint[], pits: PitRow[], redFlags: number[]): StrategyStint[] {
  return mine
    .map((stint, index) => {
      const next = mine[index + 1];
      const end = stint.lap_end ?? (next?.lap_start != null ? next.lap_start - 1 : (laps ?? stint.lap_start!));
      const pit = index > 0 ? pitOfStint(driver, stint, pits) : undefined;
      return { compound: stint.compound, from: stint.lap_start!, to: laps !== null ? Math.min(end, laps) : end, ageAtStart: stint.tyre_age_at_start, redFlag: !!pit && underRedFlag(pit, redFlags) };
    })
    .filter((stint) => stint.to >= stint.from);
}

/** The pit visit that started a stint. OpenF1 starts a stint on the pit row's lap (Monaco 2026) or the lap after it (Madrid 2026: in on 14, stint from 15). */
export const pitOfStint = (driver: number, stint: Stint, pits: PitRow[]) =>
  pits.find((candidate) => candidate.driver_number === driver && (candidate.lap_number === stint.lap_start || candidate.lap_number === stint.lap_start! - 1));

/** A driver's stints that have a first lap, in order. */
export const stintRowsOf = (driver: number, stints: Stint[]) =>
  stints.filter((stint) => stint.driver_number === driver && stint.lap_start !== null).sort((first, second) => first.stint_number - second.stint_number);

export function strategyDigest(session: { session_key: number }, drivers: Driver[], results: SessionResult[], stints: Stint[], pits: PitRow[] = [], raceControl: RaceControl[] = []): StrategyDigest {
  const byNumber = new Map(drivers.map((driver) => [driver.driver_number, driver]));
  const redFlags = redFlagTimes(raceControl);
  const entries = results
    .filter((result) => byNumber.get(result.driver_number)?.team_name)
    .map((result): StrategyDriver => {
      const driver = byNumber.get(result.driver_number)!;
      const laps = result.number_of_laps;
      return {
        number: result.driver_number,
        code: driver.name_acronym,
        team: driver.team_name!,
        colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
        finish: statusOf(result) === "finished" ? result.position : null,
        status: statusOf(result),
        laps,
        stints: driverStints(result.driver_number, laps, stintRowsOf(result.driver_number, stints), pits, redFlags),
      };
    });
  entries.sort((first, second) => (first.finish ?? Infinity) - (second.finish ?? Infinity) || (second.laps ?? 0) - (first.laps ?? 0));
  const winner = entries.find((entry) => entry.finish === 1);
  return { version: 4, sessionKey: session.session_key, laps: winner?.laps ?? Math.max(0, ...entries.map((entry) => entry.laps ?? 0)), drivers: entries };
}

const LETTER: Record<string, string> = { SOFT: "S", MEDIUM: "M", HARD: "H", INTERMEDIATE: "I", WET: "W" };

/** A strategy in compound letters, in order: "M–H", "S–M–H"; "/" before tyres changed under a red flag; "?" for a compound not known. */
export const strategyText = (stints: StrategyStint[]) =>
  stints.map((stint, index) => `${index === 0 ? "" : stint.redFlag ? "/" : "–"}${stint.compound ? (LETTER[stint.compound] ?? stint.compound.charAt(0)) : "?"}`).join("");

/** Pit stops made: a new stint, except one started by a tyre change under a red flag. */
export const stopsOf = (stints: StrategyStint[]) => stints.slice(1).filter((stint) => !stint.redFlag).length;

export type RaceStrategy = {
  round: number;
  label: string;
  strategy: StrategyDigest;
  winner: { code: string; strategy: string } | null;
  /** The strategy most finishers used, and how many of them did. */
  common: { strategy: string; count: number; of: number } | null;
  /** Typical pit stops among finishers. */
  stops: number | null;
  /** Stints (every driver's) started on a set that had already done laps, of all stints. */
  usedSets: { count: number; of: number };
  /** Stint lengths by compound, laps: the typical one and how many; a retirement's last stint (cut short) is left out. */
  stintLengths: { compound: string; median: number; count: number }[];
  /** The longest stint of the race. */
  longest: { code: string; compound: string | null; laps: number } | null;
};

export type SeasonStrategy = { rounds: RaceStrategy[] };

const COMPOUND_ORDER = ["SOFT", "MEDIUM", "HARD", "INTERMEDIATE", "WET"];

/** Every complete stint: all of a finisher's, and a non-finisher's but the last (cut short when they stopped). */
export function completeStints(strategy: StrategyDigest) {
  return strategy.drivers.flatMap((driver) => {
    const stints = driver.status === "finished" ? driver.stints : driver.stints.slice(0, -1);
    return stints.map((stint) => ({ code: driver.code, compound: stint.compound, laps: stint.to - stint.from + 1 }));
  });
}

function stintLengthsOf(strategy: StrategyDigest): Pick<RaceStrategy, "stintLengths" | "longest"> {
  const stints = completeStints(strategy);
  const compounds = [...new Set(stints.flatMap((stint) => (stint.compound ? [stint.compound] : [])))].sort((first, second) => COMPOUND_ORDER.indexOf(first) - COMPOUND_ORDER.indexOf(second));
  const longest = stints.reduce<(typeof stints)[number] | null>((best, stint) => (best === null || stint.laps > best.laps ? stint : best), null);
  return {
    stintLengths: compounds.map((compound) => {
      const laps = stints.filter((stint) => stint.compound === compound).map((stint) => stint.laps);
      return { compound, median: median(laps)!, count: laps.length };
    }),
    longest,
  };
}

export function seasonStrategy(rounds: { round: number; label: string; strategy: StrategyDigest | null }[]): SeasonStrategy {
  return {
    rounds: rounds.flatMap(({ round, label, strategy }) => {
      if (!strategy) return [];
      const finishers = strategy.drivers.filter((driver) => driver.status === "finished" && driver.stints.length > 0);
      const winner = strategy.drivers.find((driver) => driver.finish === 1);
      const counts = new Map<string, number>();
      for (const driver of finishers) counts.set(strategyText(driver.stints), (counts.get(strategyText(driver.stints)) ?? 0) + 1);
      const [top] = [...counts.entries()].sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0]));
      return [
        {
          round,
          label,
          strategy,
          winner: winner && winner.stints.length ? { code: winner.code, strategy: strategyText(winner.stints) } : null,
          common: top ? { strategy: top[0], count: top[1], of: finishers.length } : null,
          stops: median(finishers.map((driver) => stopsOf(driver.stints))),
          ...stintLengthsOf(strategy),
          usedSets: { count: strategy.drivers.flatMap((driver) => driver.stints).filter((stint) => stint.ageAtStart).length, of: strategy.drivers.flatMap((driver) => driver.stints).length },
        },
      ];
    }),
  };
}
