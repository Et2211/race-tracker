import { median } from "./car-pace";
import type { PitDigest, PitStopEntry } from "./pit-crews";
import type { RaceDigest } from "./race-digest";
import type { StewardsDigest, StewardsEntry } from "./stewards";
import { seasonStrategy, type RaceStrategy, type StrategyDigest } from "./strategy";
import { stintTrends, tyreWear, type RaceWear, type StintTrend } from "./tyre-wear";
import type { PitBattle, UndercutDigest } from "./undercut";

/**
 * One race in detail, from its stored digests: every driver's strategy, the tyre wear, every pit
 * stop, the undercut battles, where each driver started and finished and the places they made and
 * lost, and what the stewards said. Each part is null when its digest isn't stored.
 */
export type RaceStop = PitStopEntry & { /** Seconds in the pit lane against the race's median stop; negative: quicker. */ laneVsField: number | null };

export type RaceDetail = {
  year: number;
  round: number;
  label: string;
  sessionKey: number;
  strategy: RaceStrategy | null;
  wear: { compounds: RaceWear["compounds"]; trends: StintTrend[] } | null;
  stops: RaceStop[] | null;
  battles: PitBattle[] | null;
  drivers: RaceDigest["drivers"] | null;
  /** Drivers race control said anything about: incidents, penalties, warnings or deleted laps. */
  stewards: StewardsEntry[] | null;
};

export type RaceDetailInput = {
  year: number;
  round: number;
  label: string;
  sessionKey: number;
  race: RaceDigest | null;
  strategy: StrategyDigest | null;
  pits: PitDigest | null;
  undercuts: UndercutDigest | null;
  stewards: StewardsDigest | null;
};

export function raceDetail({ year, round, label, sessionKey, race, strategy, pits, undercuts, stewards }: RaceDetailInput): RaceDetail {
  const laneMedian = pits ? median(pits.stops.flatMap((stop) => (stop.lane !== null ? [stop.lane] : []))) : null;
  return {
    year,
    round,
    label,
    sessionKey,
    strategy: strategy ? (seasonStrategy([{ round, label, strategy }]).rounds[0] ?? null) : null,
    wear: race && strategy ? { compounds: tyreWear([{ round, label, race, strategy }]).races[0]?.compounds ?? {}, trends: stintTrends(race, strategy) } : null,
    stops: pits
      ? pits.stops
          .map((stop) => ({ ...stop, laneVsField: stop.lane !== null && laneMedian !== null ? stop.lane - laneMedian : null }))
          .sort((first, second) => first.lap - second.lap || first.code.localeCompare(second.code))
      : null,
    battles: undercuts?.battles ?? null,
    drivers: race?.drivers ?? null,
    stewards: stewards ? stewards.drivers.filter((entry) => entry.incidents || entry.penalties.length || entry.warnings || entry.deletedLaps) : null,
  };
}
