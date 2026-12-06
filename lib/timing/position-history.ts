import type { Lap, PositionRow } from "@/lib/openf1/types";
import { lineCrossings } from "@/lib/driver/gaps";
import { countUpTo } from "./time-index";

/** A driver's place at the end of a lap (`lap` 0: the grid), and when that was. */
export type PositionPoint = { lap: number; position: number; t: number };
export type PositionSeries = { driver: number; points: PositionPoint[] };

/**
 * Each driver's race position lap by lap: their place in the position feed at the moment they
 * crossed the line to finish the lap, so a lapped car is placed among the cars on the road, as the
 * timing screens do. Lap 0 is the grid, taken at the start of their first lap. Laps with no
 * crossing (the lap a car stopped on) and times with no position yet are left out, so a line
 * ends where a driver's race did. Sorted by driver number; `positions` must be sorted by date.
 */
export function positionHistory(laps: Lap[], positions: PositionRow[]): PositionSeries[] {
  const byDriver = new Map<number, { times: number[]; places: number[] }>();
  const sorted = new Map<number, Float64Array>();
  for (const row of positions) {
    let list = byDriver.get(row.driver_number);
    if (!list) byDriver.set(row.driver_number, (list = { times: [], places: [] }));
    list.times.push(Date.parse(row.date));
    list.places.push(row.position);
  }
  const placeAt = (driver: number, time: number): number | null => {
    const list = byDriver.get(driver);
    if (!list) return null;
    let times = sorted.get(driver);
    if (!times) sorted.set(driver, (times = Float64Array.from(list.times)));
    const index = countUpTo(times, time) - 1;
    return index >= 0 ? list.places[index] : null;
  };

  const series = new Map<number, PositionPoint[]>();
  const add = (driver: number, lap: number, time: number) => {
    const position = placeAt(driver, time);
    if (position === null) return;
    let points = series.get(driver);
    if (!points) series.set(driver, (points = []));
    points.push({ lap, position, t: time });
  };
  for (const lap of laps) if (lap.lap_number === 1 && lap.date_start) add(lap.driver_number, 0, Date.parse(lap.date_start));
  for (const [lap, crossings] of [...lineCrossings(laps).entries()].sort((first, second) => first[0] - second[0])) {
    for (const crossing of crossings) add(crossing.driver, lap, crossing.t);
  }
  return [...series.entries()].sort((first, second) => first[0] - second[0]).map(([driver, points]) => ({ driver, points }));
}

/** The series with only the points up to `time` (a replay shows no later lap), and none for a driver with no point yet. */
export function positionHistoryUpTo(history: PositionSeries[], time: number): PositionSeries[] {
  return history.map((entry) => ({ driver: entry.driver, points: entry.points.filter((point) => point.t <= time) })).filter((entry) => entry.points.length > 0);
}
