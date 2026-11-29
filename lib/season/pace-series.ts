import type { TeamPace } from "./car-pace";
import type { DriverPace } from "./driver-pace";
import type { RoundSeries } from "./round-series";

/**
 * One line on a pace chart: a team's (or a driver's) gap to the fastest car, round by round. The
 * charts draw these whatever they stand for; `TeamPace` is stored in the season file as it is, so
 * it is mapped to this when drawn.
 */
export type PaceSeries = RoundSeries & {
  /** (`values`: per round, % behind the fastest car; null where there is no time.) */
  times: (number | null)[];
  median: number | null;
  fastest: number;
};

/**
 * Drivers as lines: named in full where known, labelled by code at the line's end; the second
 * driver of a team in the list (the slower, as ranked) dashed, since teammates share a colour.
 */
export function driverSeries(drivers: DriverPace[], names: Map<number, string>): PaceSeries[] {
  const seen = new Set<string>();
  return drivers.map((driver) => {
    const dashed = seen.has(driver.team);
    seen.add(driver.team);
    return { id: String(driver.number), label: names.get(driver.number) ?? driver.code, short: driver.code, colour: driver.colour, values: driver.gaps, times: driver.times, median: driver.median, fastest: driver.fastest, dashed };
  });
}

export const teamSeries = (team: TeamPace): PaceSeries => ({ id: team.team, label: team.team, colour: team.colour, values: team.gaps, times: team.times, median: team.median, fastest: team.fastest });

/** Drivers in car pace order (fastest first), and which are their team's second (dashed): for every driver chart to agree. */
export function driverOrder(drivers: DriverPace[]): { order: string[]; dashed: string[] } {
  const lines = driverSeries(drivers, new Map());
  return { order: lines.map((line) => line.id), dashed: lines.filter((line) => line.dashed).map((line) => line.id) };
}
