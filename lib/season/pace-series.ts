import type { TeamPace } from "./car-pace";
import type { DriverPace } from "./driver-pace";

/**
 * One line on a pace chart: a team's (or a driver's) gap to the fastest car, round by round. The
 * charts draw these whatever they stand for; `TeamPace` is stored in the season file as it is, so
 * it is mapped to this when drawn.
 */
export type PaceSeries = {
  id: string;
  label: string;
  colour: string;
  /** Per round, % behind the fastest car; null where there is no time. */
  gaps: (number | null)[];
  times: (number | null)[];
  median: number | null;
  fastest: number;
  /** Drawn dashed: the second of two lines in one colour (teammates). */
  dashed?: boolean;
  /** A short name for the label at the line's end ("NOR"); the label when absent. */
  short?: string;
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
    return { id: String(driver.number), label: names.get(driver.number) ?? driver.code, short: driver.code, colour: driver.colour, gaps: driver.gaps, times: driver.times, median: driver.median, fastest: driver.fastest, dashed };
  });
}

export const teamSeries = (team: TeamPace): PaceSeries => ({ id: team.team, label: team.team, colour: team.colour, gaps: team.gaps, times: team.times, median: team.median, fastest: team.fastest });

/**
 * Where a line is at `position` (a round index, fractional between rounds), in the chart's y: on
 * the straight piece between the rounds either side, or at a round when the pointer is close to
 * one whose neighbour has no value. Null where the line has a gap.
 */
export function lineYAt(gaps: (number | null)[], position: number, yForGap: (gap: number) => number): number | null {
  const before = Math.max(0, Math.min(gaps.length - 1, Math.floor(position)));
  const after = Math.min(gaps.length - 1, before + 1);
  const from = gaps[before];
  const to = gaps[after];
  if (from !== null && to !== null) return yForGap(from) + (yForGap(to) - yForGap(from)) * (position - before);
  const nearest = Math.round(position);
  const atNearest = gaps[Math.max(0, Math.min(gaps.length - 1, nearest))];
  return atNearest !== null && Math.abs(position - nearest) <= 0.25 ? yForGap(atNearest) : null;
}

/** The line nearest the pointer, if one is within `reach` (chart units): for naming a grey line pointed at. */
export function nearestLine<T extends Pick<PaceSeries, "gaps">>(lines: T[], position: number, pointerY: number, yForGap: (gap: number) => number, reach: number): T | null {
  let best: T | null = null;
  let bestDistance = reach;
  for (const line of lines) {
    const lineY = lineYAt(line.gaps, position, yForGap);
    if (lineY === null) continue;
    const distance = Math.abs(lineY - pointerY);
    if (distance <= bestDistance) {
      best = line;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Where each chosen line's name goes, at the right of the chart: level with its last value, then
 * nudged down so no two are closer than `spacing`, and back up from `bottom` if that pushes the
 * last past it (many lines chosen). In order, top first.
 */
export function endLabels<T extends Pick<PaceSeries, "gaps">>(lines: T[], yForGap: (gap: number) => number, bottom: number, spacing: number): { line: T; y: number }[] {
  const ends = lines
    .map((line) => {
      const last = line.gaps.findLastIndex((gap) => gap !== null);
      return { line, y: last >= 0 ? yForGap(line.gaps[last]!) : bottom };
    })
    .sort((first, second) => first.y - second.y);
  for (let index = 1; index < ends.length; index++) if (ends[index].y - ends[index - 1].y < spacing) ends[index].y = ends[index - 1].y + spacing;
  if (ends.length && ends[ends.length - 1].y > bottom) {
    ends[ends.length - 1].y = bottom;
    for (let index = ends.length - 2; index >= 0; index--) if (ends[index + 1].y - ends[index].y < spacing) ends[index].y = ends[index + 1].y - spacing;
  }
  return ends;
}
