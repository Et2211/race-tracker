import { floorIndex, type CarSeries, type Trace } from "@/lib/session/telemetry";
import type { Outline } from "@/lib/track/geometry";

/**
 * One lap of car data placed by distance round the lap, for comparing laps.
 *
 * Location and car data are sampled about 3.7 times a second each, on different timestamps.
 * Each location sample is projected onto the session's outline (searching only near the previous
 * sample, so tracks that cross or run alongside themselves don't jump); car-data samples get
 * their distance by interpolating between the location samples either side. The lap starts and
 * ends where the car crosses the outline's start (s = 0), which is the same place for every car,
 * rather than at the lap's `date_start`, which OpenF1 calls approximate.
 *
 * Location timestamps jitter, so the crossings found this way are off by ~50 ms typically and
 * up to a second where the feed has gaps (Suzuka 2026 has 1.2 s holes). The official lap and
 * sector times are exact, so the trace's times are then pinned to them: at the line and at both
 * sector boundaries the time is the official one, and the correction is spread linearly by
 * distance in between. Checked on six 2026 sessions with only the line pinned, the sector
 * boundaries landed within ~50–100 ms of the official sector times (p90 under 0.2 s), which is
 * the accuracy between boundaries.
 *
 * Distances are metres; the outline is in decimetres.
 */
export type LapTrace = {
  driver: number;
  lap: number;
  /** Epoch ms when the car crossed the line to start the lap. */
  start: number;
  /** Line to line, ms. */
  duration: number;
  /** Lap length along the outline, metres. */
  length: number;
  /** Sorted by distance. */
  d: Float64Array;
  /** Ms since the lap started. */
  t: Float64Array;
  speed: Float64Array;
  throttle: Float64Array;
  /** 1 when the brake is on (OpenF1 sends 0 or about 100). */
  brake: Float64Array;
  gear: Float64Array;
};

const MARGIN_MS = 4000;
/** How far either side of the expected position to look, decimetres (a car at 360 km/h covers ~100 m per location sample at worst). */
const SEARCH_DM = 3000;
/** A location sample further than this from the outline is not trusted (pit lane, off track), decimetres. */
const MAX_OFFSET_DM = 400;
/** Location samples further apart than this leave a hole the lap can't be measured across. */
const MAX_GAP_MS = 2000;
/** If the measured lap differs from the official time by more than this, the position data is not trusted. */
const MAX_TIMING_MISMATCH_MS = 1500;

/**
 * The distance a lap's speed trace adds up to must be within this of the outline's length. On 32
 * stored 2026 sessions the median is within 1 %. The 2026 Hungaroring race is 18 % out: OpenF1's
 * positions for it measure every lap at about 3.69 km, with no gaps, against 4.38 km from the
 * speed, as if its coordinates were on another scale; placing laps along it would misplace
 * everything along it.
 */
const MAX_LENGTH_MISMATCH = 0.1;

/** The lap's official timing, to pin the trace to. Sector times may be missing. */
export type OfficialLap = { lapMs: number; sector1Ms: number | null; sector2Ms: number | null };

/** Nearest outline position to (x, y), looking only within `SEARCH_DM` of `near` when given. */
function projectNear(outline: Outline, pointX: number, pointY: number, near: number | null): { s: number; offset: number } {
  const pts = outline.points;
  const trackLength = outline.length;
  let best = { s: 0, offset: Infinity };
  for (let index = 1; index < pts.length; index++) {
    const start = pts[index - 1];
    const end = pts[index];
    if (near !== null) {
      const mid = (start.s + end.s) / 2;
      let dist = Math.abs(mid - near);
      dist = Math.min(dist, trackLength - dist);
      if (dist > SEARCH_DM) continue;
    }
    const vx = end.x - start.x;
    const vy = end.y - start.y;
    const len2 = vx * vx + vy * vy || 1;
    const fraction = Math.max(0, Math.min(1, ((pointX - start.x) * vx + (pointY - start.y) * vy) / len2));
    const offset = Math.hypot(pointX - (start.x + fraction * vx), pointY - (start.y + fraction * vy));
    if (offset < best.offset) best = { s: start.s + fraction * (end.s - start.s), offset };
  }
  return best;
}

/** Time at which an increasing series `u` (sampled at `t`) passes `target`, by interpolation; null if it never does. */
function crossing(time: number[], arcs: number[], target: number): number | null {
  for (let index = 1; index < arcs.length; index++) {
    if (arcs[index - 1] < target && arcs[index] >= target) {
      if (time[index] - time[index - 1] > MAX_GAP_MS) return null;
      return time[index - 1] + ((target - arcs[index - 1]) / (arcs[index] - arcs[index - 1] || 1)) * (time[index] - time[index - 1]);
    }
  }
  return null;
}

/**
 * The lap as a trace by distance, or a reason it can't be measured. `lapStart` is the lap's
 * `date_start`; with the official lap time it bounds the search for the line crossings.
 */
export function lapTrace(
  outline: Outline,
  trace: Trace,
  car: CarSeries,
  driver: number,
  lap: number,
  lapStart: number,
  official: OfficialLap,
): LapTrace | { error: string } {
  const lapMs = official.lapMs;
  const from = lapStart - MARGIN_MS;
  const to = lapStart + lapMs + MARGIN_MS;
  const trackLength = outline.length;

  // Location samples around the lap, as unwrapped distance along the outline.
  const tl: number[] = [];
  const arcs: number[] = [];
  let prevS: number | null = null;
  let turns = 0;
  for (let index = Math.max(0, floorIndex(trace.t, from)); index < trace.t.length && trace.t[index] <= to; index++) {
    if (trace.t[index] < from) continue;
    const projected = projectNear(outline, trace.x[index], trace.y[index], prevS);
    if (projected.offset > MAX_OFFSET_DM) {
      // Off the outline (pit lane, run-off): measuring across it would be guesswork.
      if (tl.length && trace.t[index] > lapStart && trace.t[index] < lapStart + lapMs) return { error: "The car left the racing line during this lap." };
      continue;
    }
    if (prevS !== null && projected.s < prevS - trackLength / 2) turns++;
    else if (prevS !== null && projected.s > prevS + trackLength / 2) turns--;
    prevS = projected.s;
    tl.push(trace.t[index]);
    arcs.push(projected.s + turns * trackLength);
  }
  if (tl.length < 10) return { error: "No position data for this lap." };
  for (let index = 1; index < tl.length; index++) {
    if (tl[index] - tl[index - 1] > MAX_GAP_MS && tl[index] > lapStart && tl[index - 1] < lapStart + lapMs) return { error: "Position data has a gap during this lap." };
  }

  // The line crossings nearest the lap's start and end.
  const near = (time: number) => {
    const index = Math.max(0, Math.min(tl.length - 1, floorIndex(Float64Array.from(tl), time)));
    return arcs[index];
  };
  const k0 = Math.round(near(lapStart) / trackLength);
  const start = crossing(tl, arcs, k0 * trackLength);
  const end = crossing(tl, arcs, (k0 + 1) * trackLength);
  if (start === null || end === null) return { error: "The lap's start or end is outside the loaded data." };

  // Car-data samples within the lap, placed by distance.
  const out = { d: [] as number[], t: [] as number[], speed: [] as number[], throttle: [] as number[], brake: [] as number[], gear: [] as number[] };
  let sample = 0;
  for (let index = Math.max(0, floorIndex(car.t, start)); index < car.t.length && car.t[index] <= end; index++) {
    const ct = car.t[index];
    if (ct < start) continue;
    while (sample < tl.length - 2 && tl[sample + 1] < ct) sample++;
    const fraction = (ct - tl[sample]) / (tl[sample + 1] - tl[sample] || 1);
    const dist = (arcs[sample] + fraction * (arcs[sample + 1] - arcs[sample]) - k0 * trackLength) / 10;
    out.d.push(Math.max(0, dist));
    out.t.push(ct - start);
    out.speed.push(car.speed[index]);
    out.throttle.push(car.throttle[index]);
    out.brake.push(car.brake[index] > 0 ? 1 : 0);
    out.gear.push(car.gear[index]);
  }
  if (out.d.length < 10) return { error: "No car data for this lap." };
  let driven = 0;
  for (let index = Math.max(0, floorIndex(car.t, start)); index < car.t.length - 1 && car.t[index] < end; index++) driven += (car.speed[index] / 3.6) * ((Math.min(car.t[index + 1], end) - Math.max(car.t[index], start)) / 1000);
  if (Math.abs(driven / (trackLength / 10) - 1) > MAX_LENGTH_MISMATCH) {
    return { error: `The track outline doesn't match this lap: the car drove ${(driven / 1000).toFixed(2)} km, the outline is ${(trackLength / 10000).toFixed(2)} km.` };
  }
  if (Math.abs(end - start - lapMs) > MAX_TIMING_MISMATCH_MS) return { error: "Position data doesn't line up with this lap's timing." };
  // Interpolation can put neighbouring samples a hair out of order; keep distance non-decreasing.
  for (let index = 1; index < out.d.length; index++) if (out.d[index] < out.d[index - 1]) out.d[index] = out.d[index - 1];

  // Pin to the official times at the line and the sector boundaries.
  const length = trackLength / 10;
  const raw: LapTrace = { driver, lap, start, duration: end - start, length, d: Float64Array.from(out.d), t: Float64Array.from(out.t), speed: new Float64Array(), throttle: new Float64Array(), brake: new Float64Array(), gear: new Float64Array() };
  const anchors: [number, number][] = [[0, 0]];
  if (official.sector1Ms !== null) anchors.push([outline.s1 / 10, official.sector1Ms]);
  if (official.sector1Ms !== null && official.sector2Ms !== null) anchors.push([outline.s2 / 10, official.sector1Ms + official.sector2Ms]);
  anchors.push([length, lapMs]);
  const corr = anchors.map(([distance, ms]) => ({ d: distance, c: ms - (distance >= length ? raw.duration : timeAtDistance(raw, distance)) }));
  const times = Float64Array.from(out.t, (time, index) => {
    const distance = out.d[index];
    let anchor = 1;
    while (anchor < corr.length - 1 && corr[anchor].d < distance) anchor++;
    const previous = corr[anchor - 1];
    const next = corr[anchor];
    const fraction = Math.max(0, Math.min(1, (distance - previous.d) / (next.d - previous.d || 1)));
    return time + previous.c + fraction * (next.c - previous.c);
  });
  for (let index = 1; index < times.length; index++) if (times[index] < times[index - 1]) times[index] = times[index - 1];
  return {
    driver,
    lap,
    start,
    duration: lapMs,
    length,
    d: Float64Array.from(out.d),
    t: times,
    speed: Float64Array.from(out.speed),
    throttle: Float64Array.from(out.throttle),
    brake: Float64Array.from(out.brake),
    gear: Float64Array.from(out.gear),
  };
}

/** Time into the lap (ms) when the trace reached distance `d` metres, interpolated. */
export function timeAtDistance(lap: LapTrace, distance: number): number {
  const sampleCount = lap.d.length;
  if (distance <= lap.d[0]) return lap.t[0] * (distance / (lap.d[0] || 1));
  if (distance >= lap.d[sampleCount - 1]) return lap.t[sampleCount - 1] + ((distance - lap.d[sampleCount - 1]) / Math.max(1, lap.length - lap.d[sampleCount - 1])) * (lap.duration - lap.t[sampleCount - 1]);
  const index = floorIndex(lap.d, distance);
  const fraction = (distance - lap.d[index]) / (lap.d[index + 1] - lap.d[index] || 1);
  return lap.t[index] + fraction * (lap.t[index + 1] - lap.t[index]);
}

/** A lap's trace as the page holds it: ready, still downloading, or not possible (with why). */
export type TraceState = LapTrace | { error: string } | "loading";

/** Whether a trace is ready to draw. */
export const isTrace = (state: TraceState | null): state is LapTrace => !!state && state !== "loading" && !("error" in state);
