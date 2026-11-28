import { project, type Outline } from "@/lib/track/geometry";
import { timeAtDistance, type LapTrace } from "./lap-trace";

/**
 * Corners along the lap, and how two laps took each one.
 *
 * Positions come from MultiViewer's circuit file (numbered as on the official map, so "T6" matches
 * race control's "TURN 6"), projected onto the session's outline. A file that doesn't fit the
 * outline (any corner more than 30 m off it, or out of lap order: the layout changed, as the 2021
 * Hungaroring file does) is not used. Without one, corners are found from the reference lap's speed
 * trace: every point where the car slows by at least 25 km/h and speeds up again by as much. Those
 * are numbered here and are not official turn numbers.
 */
export type Corner = { label: string; /** Metres from the line. */ d: number };
/** What `/api/sessions/[key]/corners` returns: MultiViewer's numbered turns in OpenF1's coordinates, or none. */
export type CircuitCorners = { source: "multiviewer"; year: number | null; corners: { number: number; x: number; y: number }[] } | { source: "none" };
export type CornerSet = { source: "multiviewer" | "speed"; corners: Corner[] };

const MAX_OFFSET_M = 30;

export function cornersFromMultiViewer(outline: Outline, corners: { number: number; x: number; y: number }[]): Corner[] | null {
  if (corners.length < 3) return null;
  const placed = [...corners].sort((first, second) => first.number - second.number).map((corner) => ({ c: corner, ...project(outline, corner) }));
  if (placed.some((corner) => corner.offset / 10 > MAX_OFFSET_M)) return null;
  let wraps = 0;
  for (let index = 1; index < placed.length; index++) if (placed[index].s < placed[index - 1].s) wraps++;
  if (wraps > 1) return null;
  return placed.map((corner) => ({ label: `T${corner.c.number}`, d: corner.s / 10 })).sort((first, second) => first.d - second.d);
}

/** Slowing by this much, and speeding up by as much again, makes a corner. */
const MIN_DIP_KMH = 25;

export function cornersFromSpeed(lap: LapTrace): Corner[] {
  const out: number[] = [];
  const speeds = lap.speed;
  let peak = speeds[0];
  let low = Infinity;
  let lowAt = -1;
  for (let index = 0; index < speeds.length; index++) {
    if (lowAt < 0) {
      // Looking for a drop from the last peak.
      peak = Math.max(peak, speeds[index]);
      if (peak - speeds[index] >= MIN_DIP_KMH) {
        low = speeds[index];
        lowAt = index;
      }
    } else if (speeds[index] < low) {
      low = speeds[index];
      lowAt = index;
    } else if (speeds[index] - low >= MIN_DIP_KMH) {
      out.push(lap.d[lowAt]);
      peak = speeds[index];
      lowAt = -1;
    }
  }
  return out.map((distance, index) => ({ label: `C${index + 1}`, d: distance }));
}

/** How one lap took one corner. Distances are metres; null where the lap didn't do it (no braking). */
export type CornerLap = {
  /** Distance before the corner where the brake first went on. */
  brakeBefore: number | null;
  slowest: number;
  /** Speed 100 m after the slowest point; null when the car was braking for the next corner by then. */
  exit: number | null;
  /** Ms from the zone's start to its end. */
  time: number;
};

/** The stretch belonging to each corner: up to 250 m before and 150 m after, stopping halfway to its neighbours. */
export function cornerZones(corners: Corner[], length: number): { from: number; to: number }[] {
  return corners.map((corner, index) => {
    const prev = index > 0 ? corners[index - 1].d : -Infinity;
    const next = index < corners.length - 1 ? corners[index + 1].d : Infinity;
    return { from: Math.max(0, corner.d - 250, (prev + corner.d) / 2), to: Math.min(length, corner.d + 150, (corner.d + next) / 2) };
  });
}

function speedAt(lap: LapTrace, distance: number): number {
  let index = 0;
  while (index < lap.d.length - 1 && lap.d[index + 1] <= distance) index++;
  if (index >= lap.d.length - 1) return lap.speed[lap.d.length - 1];
  const fraction = (distance - lap.d[index]) / (lap.d[index + 1] - lap.d[index] || 1);
  return lap.speed[index] + Math.max(0, Math.min(1, fraction)) * (lap.speed[index + 1] - lap.speed[index]);
}

export function cornerLap(lap: LapTrace, corner: Corner, zone: { from: number; to: number }): CornerLap {
  let brakeAt: number | null = null;
  let slowest = Infinity;
  let slowestAt = corner.d;
  for (let index = 0; index < lap.d.length; index++) {
    const distance = lap.d[index];
    if (distance < zone.from || distance > zone.to) continue;
    if (brakeAt === null && lap.brake[index] && distance <= corner.d + 30) brakeAt = distance;
    if (lap.speed[index] < slowest) {
      slowest = lap.speed[index];
      slowestAt = distance;
    }
  }
  const exitAt = Math.min(lap.length, slowestAt + 100);
  let brakingAgain = false;
  for (let index = 0; index < lap.d.length; index++) if (lap.d[index] > slowestAt && lap.d[index] <= exitAt && lap.brake[index]) brakingAgain = true;
  return {
    brakeBefore: brakeAt === null ? null : Math.max(0, corner.d - brakeAt),
    slowest: Math.round(slowest),
    exit: brakingAgain ? null : Math.round(speedAt(lap, exitAt)),
    time: timeAtDistance(lap, zone.to) - timeAtDistance(lap, zone.from),
  };
}

export type CornerRow = { corner: Corner; a: CornerLap; b: CornerLap | null; /** Seconds lap A gained on B here (negative: lost). */ gain: number | null };

export function compareCorners(corners: Corner[], lapA: LapTrace, lapB: LapTrace | null): CornerRow[] {
  const zones = cornerZones(corners, Math.min(lapA.length, lapB?.length ?? Infinity));
  return corners.map((corner, index) => {
    const ca = cornerLap(lapA, corner, zones[index]);
    const cb = lapB ? cornerLap(lapB, corner, zones[index]) : null;
    return { corner, a: ca, b: cb, gain: cb ? (cb.time - ca.time) / 1000 : null };
  });
}
