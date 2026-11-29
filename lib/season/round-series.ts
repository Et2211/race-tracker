/**
 * One line on a round-by-round chart: a team's or a driver's value in each round of the season
 * (a gap, a position, a running total). The compare charts draw these whatever they measure.
 */
export type RoundSeries = {
  id: string;
  label: string;
  colour: string;
  /** Per round; null where there is none (the line breaks). */
  values: (number | null)[];
  /** Drawn dashed: the second of two lines in one colour (teammates). */
  dashed?: boolean;
  /** A short name for the label at the line's end ("NOR"); the label when absent. */
  short?: string;
};

/**
 * Where a line is at `position` (a round index, fractional between rounds), in the chart's y: on
 * the straight piece between the rounds either side, or at a round when the pointer is close to
 * one whose neighbour has no value. Null where the line has a gap.
 */
export function lineYAt(values: (number | null)[], position: number, yForValue: (value: number) => number): number | null {
  const before = Math.max(0, Math.min(values.length - 1, Math.floor(position)));
  const after = Math.min(values.length - 1, before + 1);
  const from = values[before];
  const to = values[after];
  if (from !== null && to !== null) return yForValue(from) + (yForValue(to) - yForValue(from)) * (position - before);
  const nearest = Math.round(position);
  const atNearest = values[Math.max(0, Math.min(values.length - 1, nearest))];
  return atNearest !== null && Math.abs(position - nearest) <= 0.25 ? yForValue(atNearest) : null;
}

/** The line nearest the pointer, if one is within `reach` (chart units): for naming a grey line pointed at. */
export function nearestLine<T extends Pick<RoundSeries, "values">>(lines: T[], position: number, pointerY: number, yForValue: (value: number) => number, reach: number): T | null {
  let best: T | null = null;
  let bestDistance = reach;
  for (const line of lines) {
    const lineY = lineYAt(line.values, position, yForValue);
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
export function endLabels<T extends Pick<RoundSeries, "values">>(lines: T[], yForValue: (value: number) => number, bottom: number, spacing: number): { line: T; y: number }[] {
  const ends = lines
    .map((line) => {
      const last = line.values.findLastIndex((value) => value !== null);
      return { line, y: last >= 0 ? yForValue(line.values[last]!) : bottom };
    })
    .sort((first, second) => first.y - second.y);
  for (let index = 1; index < ends.length; index++) if (ends[index].y - ends[index - 1].y < spacing) ends[index].y = ends[index - 1].y + spacing;
  if (ends.length && ends[ends.length - 1].y > bottom) {
    ends[ends.length - 1].y = bottom;
    for (let index = ends.length - 2; index >= 0; index--) if (ends[index + 1].y - ends[index].y < spacing) ends[index].y = ends[index + 1].y - spacing;
  }
  return ends;
}
