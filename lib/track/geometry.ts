// Track geometry in OpenF1 location units (decimetres, arbitrary origin).

export type Point = { x: number; y: number };
export type TimedPoint = Point & { t: number };
export type OutlinePoint = Point & { s: number };

/** A closed lap line with cumulative arc length `s` and the two timing-sector boundaries. */
export type Outline = { points: OutlinePoint[]; length: number; s1: number; s2: number };

export const distance = (from: Point, to: Point) => Math.hypot(from.x - to.x, from.y - to.y);

/** Linear interpolation of a time-sorted trace. Null outside the trace or across a gap longer than `maxGapMs`. */
export function positionAt(trace: TimedPoint[], time: number, maxGapMs = 2000): TimedPoint | null {
  if (trace.length === 0 || time < trace[0].t || time > trace[trace.length - 1].t) return null;
  let lo = 0;
  let hi = trace.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (trace[mid].t <= time) lo = mid;
    else hi = mid;
  }
  const before = trace[lo];
  const after = trace[hi];
  if (after.t - before.t > maxGapMs) return null;
  const fraction = after.t === before.t ? 0 : (time - before.t) / (after.t - before.t);
  return { t: time, x: before.x + (after.x - before.x) * fraction, y: before.y + (after.y - before.y) * fraction };
}

/**
 * Build the outline from one car's trace over one lap. The sector boundaries are where
 * that car was when its sector 1 and sector 2 times elapsed.
 */
export function buildOutline(
  trace: TimedPoint[],
  lapStart: number,
  sector1: number,
  sector2: number,
  lapDuration: number,
): Outline {
  const lapEnd = lapStart + lapDuration * 1000;
  const first = positionAt(trace, lapStart);
  const last = positionAt(trace, lapEnd);
  if (!first || !last) throw new Error("Trace does not cover the whole lap");
  const raw = [first, ...trace.filter((timedPoint) => timedPoint.t > lapStart && timedPoint.t < lapEnd), last];
  const timed: (OutlinePoint & { t: number })[] = [];
  let arc = 0;
  raw.forEach((timedPoint, index) => {
    if (index > 0) arc += distance(raw[index - 1], timedPoint);
    timed.push({ x: timedPoint.x, y: timedPoint.y, s: arc, t: timedPoint.t });
  });
  const arcAt = (time: number) => {
    for (let index = 1; index < timed.length; index++) {
      if (timed[index].t >= time) {
        const previous = timed[index - 1];
        const current = timed[index];
        return previous.s + ((time - previous.t) / (current.t - previous.t || 1)) * (current.s - previous.s);
      }
    }
    return arc;
  };
  return {
    points: timed.map((point) => ({ x: point.x, y: point.y, s: point.s })),
    length: arc,
    s1: arcAt(lapStart + sector1 * 1000),
    s2: arcAt(lapStart + (sector1 + sector2) * 1000),
  };
}

/** Nearest point on the outline: arc position `s` and lateral distance `offset`. */
export function project(outline: Outline, point: Point): { s: number; offset: number } {
  let best = { s: 0, offset: Infinity };
  const pts = outline.points;
  for (let index = 1; index < pts.length; index++) {
    const start = pts[index - 1];
    const end = pts[index];
    const vx = end.x - start.x;
    const vy = end.y - start.y;
    const len2 = vx * vx + vy * vy || 1;
    const fraction = Math.max(0, Math.min(1, ((point.x - start.x) * vx + (point.y - start.y) * vy) / len2));
    const offset = Math.hypot(point.x - (start.x + fraction * vx), point.y - (start.y + fraction * vy));
    if (offset < best.offset) best = { s: start.s + fraction * (end.s - start.s), offset };
  }
  return best;
}

/** Point and unit tangent at arc position `s` (wraps around the lap). */
export function pointAt(outline: Outline, arc: number): Point & { tx: number; ty: number } {
  const pts = outline.points;
  const target = ((arc % outline.length) + outline.length) % outline.length;
  for (let index = 1; index < pts.length; index++) {
    if (pts[index].s >= target) {
      const start = pts[index - 1];
      const end = pts[index];
      const seg = end.s - start.s || 1;
      const fraction = (target - start.s) / seg;
      return { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction, tx: (end.x - start.x) / seg, ty: (end.y - start.y) / seg };
    }
  }
  const start = pts[pts.length - 2];
  const end = pts[pts.length - 1];
  const seg = end.s - start.s || 1;
  return { x: end.x, y: end.y, tx: (end.x - start.x) / seg, ty: (end.y - start.y) / seg };
}

/** Outline points between two arc positions, end points interpolated. Wraps when `from > to`. */
export function slice(outline: Outline, from: number, to: number): Point[] {
  if (from > to) return [...slice(outline, from, outline.length), ...slice(outline, 0, to)];
  const inner = outline.points.filter((point) => point.s > from && point.s < to);
  return [pointAt(outline, from), ...inner, pointAt(outline, Math.min(to, outline.length))].map((point) => ({ x: point.x, y: point.y }));
}

export type Sector = 1 | 2 | 3;
export const sectorAt = (outline: Outline, arc: number): Sector => (arc < outline.s1 ? 1 : arc < outline.s2 ? 2 : 3);
