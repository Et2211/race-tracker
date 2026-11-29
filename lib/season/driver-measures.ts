import type { DriverRound, DriverSeason } from "./driver-season";
import { netTrack } from "./racecraft";
import { positionScale, totalScale, type RoundScale } from "./round-scale";
import type { RoundSeries } from "./round-series";

/**
 * Round-by-round measures of each driver's season, for the compare charts on the season tabs:
 * places (qualifying, grid, finish), and running totals (net passes on track, penalties).
 *
 * A running total starts at the driver's first race and stops at their last, carried flat
 * through rounds they missed in between. It breaks at a round with nothing stored, so missing
 * data never reads as a zero.
 */
export type DriverMeasureId = "qualifying" | "grid" | "finish" | "passes" | "penalties";

type Measure = { label: string; kind: "place" | "total"; value: (round: DriverRound) => number | null; measure: string; signed?: boolean; missing?: string };

export const DRIVER_MEASURES: Record<DriverMeasureId, Measure> = {
  qualifying: { label: "Qualifying", kind: "place", value: (round) => round.qualifying, measure: "qualifying place" },
  grid: { label: "Grid", kind: "place", value: (round) => round.grid, measure: "place on the grid" },
  finish: { label: "Finish", kind: "place", value: (round) => round.finish, measure: "finishing place", missing: "not finished" },
  passes: { label: "Net passes", kind: "total", value: (round) => (round.passes ? netTrack(round.passes) : null), measure: "passes on track made minus lost, added up through the season", signed: true },
  // Present in the round (qualifying or race): their penalties that weekend, often none.
  penalties: { label: "Penalties", kind: "total", value: (round) => round.penalties.length, measure: "penalties, added up through the season" },
};

/** Where every round of the season sits, and whether anything was stored for this measure in it. */
type RoundSlot = { round: number; label: string };

/**
 * A stored value as a number, or null. OpenF1 sometimes gives a status where a place should be (2026
 * round 17: Hadjar's qualifying "position" is "RT"); that counts as no place.
 */
const numberOrNull = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** One driver's values on a measure, per round of `rounds` (places as they are; totals added up). */
export function measureValues(id: DriverMeasureId, driver: DriverSeason, rounds: RoundSlot[], stored: Set<number>): (number | null)[] {
  const measure = DRIVER_MEASURES[id];
  const byRound = new Map(driver.rounds.map((round) => [round.round, round]));
  const counted = rounds.map((slot) => {
    const round = byRound.get(slot.round);
    return round ? numberOrNull(measure.value(round)) : null;
  });
  if (measure.kind === "place") return counted;
  const first = counted.findIndex((value) => value !== null);
  const last = counted.findLastIndex((value) => value !== null);
  let total = 0;
  return rounds.map((slot, index) => {
    if (first < 0 || index < first || index > last || !stored.has(slot.round)) return null;
    total += counted[index] ?? 0;
    return total;
  });
}

/** The rounds with something stored for a measure: a race (places from a race, passes), or any session. */
export function storedRounds(id: DriverMeasureId, drivers: DriverSeason[]): Set<number> {
  const raceOnly = id === "grid" || id === "finish" || id === "passes";
  return new Set(drivers.flatMap((driver) => driver.rounds.filter((round) => !raceOnly || round.status !== null).map((round) => round.round)));
}

/**
 * Every driver as a line on a measure, in `order` (ids; others after), labelled by code, named in
 * full, dashed where `dashed` says (a team's second driver).
 */
export function measureLines(id: DriverMeasureId, drivers: DriverSeason[], rounds: RoundSlot[], order: string[], dashed: string[]): RoundSeries[] {
  const stored = storedRounds(id, drivers);
  const rank = (driver: DriverSeason) => {
    const place = order.indexOf(String(driver.number));
    return place < 0 ? Infinity : place;
  };
  return [...drivers]
    .sort((first, second) => rank(first) - rank(second) || first.number - second.number)
    .map((driver) => ({ id: String(driver.number), label: driver.name, short: driver.code, colour: driver.colour, dashed: dashed.includes(String(driver.number)), values: measureValues(id, driver, rounds, stored) }));
}

/** The scale for a measure's lines: P1 down to the last place, or a total taking in zero. */
export function measureScale(id: DriverMeasureId, lines: RoundSeries[]): RoundScale {
  const measure = DRIVER_MEASURES[id];
  const values = lines.flatMap((line) => line.values.filter((value): value is number => value !== null));
  return measure.kind === "place" ? positionScale(Math.max(20, ...values), measure.measure, measure.missing) : totalScale(values, measure.measure, measure.signed);
}

/** The lines a total chart starts with: the `count` highest at the end of the season. */
export function topByTotal(lines: RoundSeries[], count: number): string[] {
  const lastOf = (line: RoundSeries) => line.values.findLast((value) => value !== null) ?? -Infinity;
  return [...lines].sort((first, second) => lastOf(second) - lastOf(first)).slice(0, count).map((line) => line.id);
}
