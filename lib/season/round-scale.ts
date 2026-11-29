import { gapPct, roundTicks } from "./car-pace";

/**
 * The y scale of a round-by-round chart: which value sits at the top and at the bottom (so a P1 or
 * the fastest car can be at the top), its gridlines, and how values read. The chart puts lines and
 * its tooltip in top-to-bottom order, so the best is listed first whichever way up the scale is.
 */
export type RoundScale = {
  top: number;
  bottom: number;
  ticks: number[];
  tickText: (value: number) => string;
  /** A value in the tooltip; null where a line has none that round. */
  valueText: (value: number | null) => string;
  /** Values beyond `bottom` are drawn at it and marked ▼ (a wet qualifying, on the pace scale). */
  clampBottom?: boolean;
  /** A stronger line at zero, for values either side of it. */
  zeroLine?: boolean;
  /** What a value is, for screen readers: "gap to the fastest car in each qualifying". */
  measure: string;
};

/** Where a value sits between the scale's top (0) and bottom (1), clamped where the scale says. */
export function scaleFraction(scale: RoundScale, value: number): number {
  const fraction = scale.bottom === scale.top ? 0 : (value - scale.top) / (scale.bottom - scale.top);
  return scale.clampBottom ? Math.min(fraction, 1) : fraction;
}

/** Car or driver pace: % behind the fastest car, 0 at the top, cut off at the shared ceiling. */
export const paceScale = (ceiling: number): RoundScale => ({
  top: 0,
  bottom: ceiling,
  ticks: roundTicks(ceiling, 4),
  tickText: (tick) => (tick === 0 ? "0" : `${Number(tick.toFixed(2))}%`),
  valueText: (gap) => (gap === null ? "no time" : gap === 0 ? "fastest" : gapPct(gap)),
  clampBottom: true,
  measure: "gap to the fastest car in each qualifying",
});

/** Places, P1 at the top. */
export const positionScale = (last: number, measure: string, missing = "–"): RoundScale => ({
  top: 1,
  bottom: Math.max(2, last),
  ticks: [1, 5, 10, 15, 20, 25].filter((tick) => tick <= Math.max(2, last)),
  tickText: (tick) => `P${tick}`,
  valueText: (place) => (place === null ? missing : `P${place}`),
  measure,
});

/** A gridline step that gives about four to six lines over `span`. */
function step(span: number): number {
  return [1, 2, 5, 10, 20, 50, 100].find((candidate) => span / candidate <= 6) ?? 100;
}

/** A running total, highest at the top, always taking in zero; `signed` totals read "+3". */
export function totalScale(values: number[], measure: string, signed = false): RoundScale {
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const gap = step(Math.max(1, high - low));
  const top = Math.ceil(high / gap) * gap || gap;
  const bottom = Math.floor(low / gap) * gap;
  const ticks: number[] = [];
  for (let tick = bottom; tick <= top; tick += gap) ticks.push(tick);
  const text = (value: number) => (signed && value > 0 ? `+${value}` : String(value));
  return { top, bottom, ticks, tickText: text, valueText: (value) => (value === null ? "–" : text(value)), zeroLine: low < 0, measure };
}
