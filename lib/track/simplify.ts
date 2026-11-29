import type { Point } from "./geometry";

/** Distance from `point` to the segment from `start` to `end`. */
function segmentDistance(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  const along = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + along * dx), point.y - (start.y + along * dy));
}

/**
 * Fewer points for the same line (Ramer–Douglas–Peucker): drops every point within `tolerance`
 * of the line through its neighbours that are kept. The first and last points always stay.
 */
export function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length <= 2) return points;
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop()!;
    let furthest = -1;
    let furthestDistance = tolerance;
    for (let index = from + 1; index < to; index++) {
      const distance = segmentDistance(points[index], points[from], points[to]);
      if (distance > furthestDistance) {
        furthest = index;
        furthestDistance = distance;
      }
    }
    if (furthest < 0) continue;
    keep[furthest] = true;
    stack.push([from, furthest], [furthest, to]);
  }
  return points.filter((_, index) => keep[index]);
}

/** The points of an SVG path made of M and L commands ("M1 2 L3 4 Z"). */
export function pathPoints(path: string): Point[] {
  return [...path.matchAll(/[ML]\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/g)].map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
}
