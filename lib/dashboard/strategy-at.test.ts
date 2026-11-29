import { describe, expect, it } from "vitest";
import type { Driver, PitRow, RaceControl, Stint } from "@/lib/openf1/types";
import type { RaceRow } from "@/lib/timing/race";
import { fixture } from "@/test/fixtures";
import { strategyAt, type StrategyAtInput } from "./strategy-at";

const slug = "2026-madrid-race";
const row = (driver: number, position: number, lapNumber: number | null): RaceRow => ({ driver, position, lapNumber, gap: null, interval: null, sectors: [null, null, null], marks: [null, null, null], lapTime: null }) as RaceRow;
// Norris (1) pitted from medium to hard at the end of lap 15, leaving the lane at 13:30:20.8.
const PIT_OUT = Date.parse("2026-09-13T13:30:20.779Z");
const input = (overrides: Partial<StrategyAtInput>): StrategyAtInput => ({
  sessionKey: 11369,
  drivers: fixture<Driver[]>(slug, "drivers"),
  rows: [row(1, 1, 14), row(12, 2, 14)],
  retired: [],
  stints: fixture<Stint[]>(slug, "stints"),
  pits: fixture<PitRow[]>(slug, "pit"),
  raceControl: fixture<RaceControl[]>(slug, "race_control"),
  totalLaps: 57,
  beforeStart: false,
  time: PIT_OUT - 60_000,
  ...overrides,
});
const norris = (digest: ReturnType<typeof strategyAt>) => digest.drivers.find((driver) => driver.code === "NOR")!;

describe("the tyre strategy at a moment of a race (2026 Madrid)", () => {
  it("shows each car's stints up to the lap it is on, in the running order", () => {
    const digest = strategyAt(input({}));
    expect(digest.laps).toBe(57);
    expect(digest.drivers.map((driver) => driver.finish)).toEqual([1, 2]);
    expect(norris(digest)).toMatchObject({ laps: 15, stints: [{ compound: "MEDIUM", from: 1, to: 15, ageAtStart: 0, redFlag: false }] });
  });

  it("shows a new stint only once the car has left the pit lane", () => {
    expect(norris(strategyAt(input({ rows: [row(1, 1, 15)], time: PIT_OUT - 1000 }))).stints).toHaveLength(1);
    expect(norris(strategyAt(input({ rows: [row(1, 3, 15)], time: PIT_OUT + 1000 }))).stints).toEqual([
      { compound: "MEDIUM", from: 1, to: 15, ageAtStart: 0, redFlag: false },
      { compound: "HARD", from: 16, to: 16, ageAtStart: 0, redFlag: false },
    ]);
  });

  it("shows nothing before lights out, and a retired car's stints to its last lap", () => {
    expect(norris(strategyAt(input({ beforeStart: true, rows: [row(1, 1, null)] }))).stints).toEqual([]);
    const out = norris(strategyAt(input({ rows: [row(12, 1, 20), row(1, 2, 10)], retired: [1] })));
    expect(out).toMatchObject({ finish: null, status: "retired", laps: 10, stints: [{ compound: "MEDIUM", from: 1, to: 10 }] });
  });

  it("live, without a race distance, runs the chart to the leader's lap", () => {
    expect(strategyAt(input({ totalLaps: null, rows: [row(1, 1, 14), row(12, 2, 13)] })).laps).toBe(15);
  });
});
