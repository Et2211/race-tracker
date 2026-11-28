import type { CarDataRow, LocationRow } from "@/lib/openf1/types";
import type { TelemetryChunk } from "./types";

const delta = (values: number[]) => values.map((value, index) => (index === 0 ? value : value - values[index - 1]));
const undelta = (values: number[]) => {
  const out = new Float64Array(values.length);
  let acc = 0;
  values.forEach((value, index) => {
    acc += value;
    out[index] = acc;
  });
  return out;
};

/** Pack raw OpenF1 rows for one window. Location rows at exactly (0, 0) mean "no position" and are dropped. */
export function encodeChunk(index: number, from: number, to: number, location: LocationRow[], carData: CarDataRow[]): TelemetryChunk {
  const drivers = new Set<number>([...location.map((locationRow) => locationRow.driver_number), ...carData.map((carDataRow) => carDataRow.driver_number)]);
  const cars = [...drivers].sort((first, second) => first - second).map((driver) => {
    const loc = location
      .filter((locationRow) => locationRow.driver_number === driver && !(locationRow.x === 0 && locationRow.y === 0))
      .map((locationRow) => ({ t: Date.parse(locationRow.date) - from, x: locationRow.x, y: locationRow.y }))
      .sort((first, second) => first.t - second.t);
    const car = carData
      .filter((carDataRow) => carDataRow.driver_number === driver)
      .map((carDataRow) => ({ ...carDataRow, t: Date.parse(carDataRow.date) - from }))
      .sort((first, second) => first.t - second.t);
    return {
      driver,
      loc: { t: delta(loc.map((point) => point.t)), x: delta(loc.map((point) => point.x)), y: delta(loc.map((point) => point.y)) },
      car: {
        t: delta(car.map((row) => row.t)),
        speed: car.map((row) => row.speed),
        throttle: car.map((row) => row.throttle),
        brake: car.map((row) => row.brake),
        gear: car.map((row) => row.n_gear),
        rpm: car.map((row) => row.rpm),
      },
    };
  });
  return { index, from, to, cars };
}

/** A time-sorted position trace in typed arrays. Times are epoch ms. */
export type Trace = { t: Float64Array; x: Float64Array; y: Float64Array };
/** A time-sorted car-data series. */
export type CarSeries = { t: Float64Array; speed: Float64Array; throttle: Float64Array; brake: Float64Array; gear: Float64Array; rpm: Float64Array };

export function decodeChunk(chunk: TelemetryChunk): Map<number, { trace: Trace; car: CarSeries }> {
  const out = new Map<number, { trace: Trace; car: CarSeries }>();
  for (const car of chunk.cars) {
    const lt = undelta(car.loc.t).map((value) => value + chunk.from);
    const ct = undelta(car.car.t).map((value) => value + chunk.from);
    out.set(car.driver, {
      trace: { t: lt, x: undelta(car.loc.x), y: undelta(car.loc.y) },
      car: {
        t: ct,
        speed: Float64Array.from(car.car.speed),
        throttle: Float64Array.from(car.car.throttle),
        brake: Float64Array.from(car.car.brake),
        gear: Float64Array.from(car.car.gear),
        rpm: Float64Array.from(car.car.rpm),
      },
    });
  }
  return out;
}

/** Index of the last element of a sorted array that is <= t, or -1. */
export function floorIndex(times: Float64Array, time: number): number {
  let lo = 0;
  let hi = times.length - 1;
  if (hi < 0 || times[0] > time) return -1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (times[mid] <= time) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** A Float64Array that grows by doubling, so appending a second of data copies only that second. */
class Growable {
  private values = new Float64Array(256);
  private used = 0;
  push(src: Float64Array) {
    const need = this.used + src.length;
    if (need > this.values.length) {
      let cap = this.values.length;
      while (cap < need) cap *= 2;
      const buffer = new Float64Array(cap);
      buffer.set(this.values.subarray(0, this.used));
      this.values = buffer;
    }
    this.values.set(src, this.used);
    this.used = need;
  }
  view() {
    return this.values.subarray(0, this.used);
  }
}

type DriverBuffers = { t: Growable; x: Growable; y: Growable; ct: Growable; speed: Growable; throttle: Growable; brake: Growable; gear: Growable; rpm: Growable };
const newBuffers = (): DriverBuffers => ({ t: new Growable(), x: new Growable(), y: new Growable(), ct: new Growable(), speed: new Growable(), throttle: new Growable(), brake: new Growable(), gear: new Growable(), rpm: new Growable() });

/**
 * Telemetry for the loaded parts of a session, merged per driver. Pieces that come after
 * everything loaded so far (a replay's next window, a live session's newest seconds) are
 * appended in place; anything earlier, or a piece replacing one already loaded, rebuilds the
 * merged arrays from all pieces.
 */
export class TelemetryIndex {
  private chunks = new Map<number, { from: number; to: number; data: Map<number, { trace: Trace; car: CarSeries }> }>();
  private buffers = new Map<number, DriverBuffers>();
  private end = -Infinity;
  private rangeCache: [number, number][] | null = null;
  traces = new Map<number, Trace>();
  cars = new Map<number, CarSeries>();

  add(chunk: TelemetryChunk): void {
    this.addMany([chunk]);
  }

  addMany(chunks: TelemetryChunk[]): void {
    if (chunks.length === 0) return;
    const sorted = [...chunks].sort((first, second) => first.from - second.from);
    let inOrder = true;
    let end = this.end;
    for (const chunk of sorted) {
      if (this.chunks.has(chunk.index) || chunk.from < end) inOrder = false;
      end = Math.max(end, chunk.to);
    }
    const decoded = sorted.map((chunk) => ({ chunk: chunk, data: decodeChunk(chunk) }));
    for (const { chunk, data } of decoded) this.chunks.set(chunk.index, { from: chunk.from, to: chunk.to, data });
    this.rangeCache = null;
    if (inOrder) {
      for (const { data } of decoded) this.append(data);
      this.end = end;
    } else {
      this.rebuild();
    }
  }

  has(index: number): boolean {
    return this.chunks.has(index);
  }

  /** Whether telemetry for time t has been loaded. */
  covers(time: number): boolean {
    const ranges = this.ranges();
    let lo = 0;
    let hi = ranges.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (time < ranges[mid][0]) hi = mid - 1;
      else if (time >= ranges[mid][1]) lo = mid + 1;
      else return true;
    }
    return false;
  }

  /** Whether any car has a position sample within `ms` of t (loaded windows can be empty: the 2026 Monaco race has none). */
  hasPositionsNear(time: number, ms = 5000): boolean {
    for (const trace of this.traces.values()) {
      const index = floorIndex(trace.t, time + ms);
      if (index >= 0 && trace.t[index] >= time - ms) return true;
    }
    return false;
  }

  /** Loaded [from, to) ranges, merged where adjacent. */
  ranges(): [number, number][] {
    if (this.rangeCache) return this.rangeCache;
    const sorted = [...this.chunks.values()].sort((first, second) => first.from - second.from);
    const out: [number, number][] = [];
    for (const chunk of sorted) {
      const last = out[out.length - 1];
      if (last && chunk.from <= last[1]) last[1] = Math.max(last[1], chunk.to);
      else out.push([chunk.from, chunk.to]);
    }
    this.rangeCache = out;
    return out;
  }

  private append(data: Map<number, { trace: Trace; car: CarSeries }>): void {
    for (const [driver, { trace, car }] of data) {
      let driverBuffers = this.buffers.get(driver);
      if (!driverBuffers) this.buffers.set(driver, (driverBuffers = newBuffers()));
      driverBuffers.t.push(trace.t);
      driverBuffers.x.push(trace.x);
      driverBuffers.y.push(trace.y);
      driverBuffers.ct.push(car.t);
      driverBuffers.speed.push(car.speed);
      driverBuffers.throttle.push(car.throttle);
      driverBuffers.brake.push(car.brake);
      driverBuffers.gear.push(car.gear);
      driverBuffers.rpm.push(car.rpm);
      this.traces.set(driver, { t: driverBuffers.t.view(), x: driverBuffers.x.view(), y: driverBuffers.y.view() });
      this.cars.set(driver, { t: driverBuffers.ct.view(), speed: driverBuffers.speed.view(), throttle: driverBuffers.throttle.view(), brake: driverBuffers.brake.view(), gear: driverBuffers.gear.view(), rpm: driverBuffers.rpm.view() });
    }
  }

  private rebuild(): void {
    this.buffers = new Map();
    this.traces = new Map();
    this.cars = new Map();
    this.end = -Infinity;
    for (const chunk of [...this.chunks.values()].sort((first, second) => first.from - second.from)) {
      this.append(chunk.data);
      this.end = Math.max(this.end, chunk.to);
    }
  }
}

/** Interpolated position at time t; null outside the trace or across a gap longer than maxGapMs. */
export function traceAt(trace: Trace, time: number, maxGapMs = 2000): { x: number; y: number } | null {
  const index = floorIndex(trace.t, time);
  if (index < 0 || index >= trace.t.length - 1) return index === trace.t.length - 1 && trace.t[index] === time ? { x: trace.x[index], y: trace.y[index] } : null;
  const ta = trace.t[index];
  const tb = trace.t[index + 1];
  if (tb - ta > maxGapMs) return null;
  const fraction = (time - ta) / (tb - ta || 1);
  return { x: trace.x[index] + (trace.x[index + 1] - trace.x[index]) * fraction, y: trace.y[index] + (trace.y[index + 1] - trace.y[index]) * fraction };
}
