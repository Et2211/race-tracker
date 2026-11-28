import { describe, expect, it } from "vitest";
import type { CarDataRow, Lap, LocationRow, RaceControl } from "@/lib/openf1/types";
import { assembleMeta } from "@/lib/session/assemble";
import type { SessionMeta } from "@/lib/session/types";
import { fixture } from "@/test/fixtures";
import { BucketCollector, decodeBucket, encodeBucket, LATE_MS, QUIET_MS } from "./buckets";
import { mergeLiveRows } from "./merge";
import { newestPerRecord, rowKey } from "./topics";

const T0 = Date.parse("2026-11-21T04:00:00Z"); // a whole second
const loc = (driver: number, ms: number): LocationRow => ({ driver_number: driver, date: new Date(T0 + ms).toISOString(), x: 100 + ms, y: -ms, z: 0 });
const car = (driver: number, ms: number): CarDataRow => ({ driver_number: driver, date: new Date(T0 + ms).toISOString(), speed: 300, throttle: 99, brake: 0, n_gear: 8, rpm: 11000 });

describe("live telemetry buckets", () => {
  it("survive encoding", () => {
    const bucket = { second: T0 / 1000, location: [loc(1, 120), loc(44, 870)], carData: [car(1, 50)] };
    expect(decodeBucket(bucket.second, encodeBucket(bucket).data)).toEqual(bucket);
  });

  it("are identical from two overlapping relays, each starting at its first complete second", () => {
    const stream = Array.from({ length: 40 }, (_, index) => index * 250).flatMap((ms) => [loc(1, ms), loc(44, ms + 10)]);
    const early = new BucketCollector();
    early.setSubscribed(T0 - 2000);
    const late = new BucketCollector();
    late.setSubscribed(T0 + 3600); // subscribed during second 3
    for (const row of stream) early.add("location", row, Date.parse(row.date));
    for (const row of stream.filter((locationRow) => Date.parse(locationRow.date) >= T0 + 3600)) late.add("location", row, Date.parse(row.date));
    const now = T0 + 10_000;
    const earlyData = new Map(early.takeClosed(now).map((bucket) => [bucket.second, encodeBucket(bucket).data]));
    const lateData = new Map(late.takeClosed(now).map((bucket) => [bucket.second, encodeBucket(bucket).data]));
    expect([...lateData.keys()][0]).toBe(T0 / 1000 + 4); // second 3 was partial for the late relay
    for (const [second, data] of lateData) expect(earlyData.get(second)).toBe(data);
  });

  it("hold a second open until samples for it can no longer arrive", () => {
    const collector = new BucketCollector();
    collector.setSubscribed(T0 - 1000);
    collector.add("location", loc(1, 0), T0); // joins in second 0, so second 1 is the first whole one
    collector.add("location", loc(1, 1100), T0 + 1100);
    expect(collector.takeClosed(T0 + 1100)).toEqual([]);
    collector.add("location", loc(1, 2000 + LATE_MS), T0 + 2000 + LATE_MS);
    expect(collector.takeClosed(T0 + 2000 + LATE_MS).map((bucket) => bucket.second)).toEqual([T0 / 1000 + 1]);
  });

  it("wait for the slower data type, unless it has gone quiet", () => {
    const collector = new BucketCollector();
    collector.setSubscribed(T0 - 1000);
    collector.add("location", loc(1, 500), T0 + 500); // first sample in second 0: second 1 is the first whole one
    collector.add("location", loc(1, 1200), T0 + 1200);
    collector.add("car_data", car(1, 1300), T0 + 1300);
    collector.add("car_data", car(1, 11_000), T0 + 11_000); // car data has run ~10 s ahead of positions
    expect(collector.takeClosed(T0 + 11_000)).toEqual([]); // positions were heard 9.8 s ago: still waited for
    // Positions unheard of for longer than QUIET_MS: car data alone closes the seconds.
    expect(collector.takeClosed(T0 + 1200 + QUIET_MS + 1).map((bucket) => bucket.second)).toContain(T0 / 1000 + 1);
  });
});

describe("live rows", () => {
  const madrid = "2026-madrid-race";
  const base = (): SessionMeta =>
    assembleMeta({
      session: fixture(madrid, "session"),
      meeting: fixture(madrid, "meeting"),
      drivers: [],
      laps: [],
      raceControl: [],
      positions: [],
      intervals: [],
      pits: [],
      results: [],
      outline: null,
      outlineNote: "",
      multiviewer: null,
      learned: null,
      qualifying: null,
      source: "live",
    });

  it("replace a lap with its newer version and add new messages in time order", () => {
    const lap = fixture<Lap[]>(madrid, "laps").find((lap) => lap.lap_number === 10 && lap.driver_number === 63)!;
    const partial = { ...lap, duration_sector_2: null, duration_sector_3: null, lap_duration: null };
    const rc = fixture<RaceControl[]>(madrid, "race_control").slice(5, 7);
    let meta = mergeLiveRows(base(), [
      { topic: "laps", payload: partial },
      { topic: "race_control", payload: rc[1] },
    ]);
    meta = mergeLiveRows(meta, [
      { topic: "laps", payload: lap },
      { topic: "race_control", payload: rc[0] },
    ]);
    expect(meta.laps).toHaveLength(1);
    expect(meta.laps[0].lap_duration).toBe(lap.lap_duration);
    expect(meta.raceControl.map((message) => message.message)).toEqual(rc.map((message) => message.message));
  });

  it("are identified by what they describe, not by the feed's keys", () => {
    expect(rowKey("laps", { driver_number: 63, lap_number: 10, _key: "x" })).toBe("63|10");
    expect(rowKey("stints", { driver_number: 63, stint_number: 2 })).toBe("63|2");
    expect(rowKey("position", { driver_number: 63 })).toBeNull(); // no date: cannot be placed
  });

  it("are written once per record, the newest version", () => {
    const rows = [
      { topic: "laps", key: "63|10", msg_id: 5, payload: { v: 1 } },
      { topic: "laps", key: "63|10", msg_id: 9, payload: { v: 2 } },
      { topic: "laps", key: "63|10", msg_id: 7, payload: { v: "stale" } },
      { topic: "laps", key: "63|11", msg_id: null, payload: { v: 3 } },
    ];
    expect(newestPerRecord(rows).map((row) => row.payload)).toEqual([{ v: 2 }, { v: 3 }]);
  });

  it("do not let one update's additions leak into another applied to the same session", () => {
    // React's StrictMode runs a state update twice on the same input; any shared bookkeeping
    // between the two runs would place records wrongly.
    const lap = fixture<Lap[]>(madrid, "laps").find((lap) => lap.lap_number === 10 && lap.driver_number === 63)!;
    const start = mergeLiveRows(base(), [{ topic: "laps", payload: { ...lap, lap_number: 9 } }]);
    mergeLiveRows(start, [{ topic: "laps", payload: lap }]); // adds lap 10
    const other = mergeLiveRows(start, [
      { topic: "laps", payload: { ...lap, lap_number: 11 } },
      { topic: "laps", payload: lap },
    ]);
    expect(other.laps.map((lap) => lap.lap_number)).toEqual([9, 10, 11]);
  });
});
