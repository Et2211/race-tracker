import { describe, expect, it } from "vitest";
import type { DriverRound, DriverSeason } from "./driver-season";
import { measureLines, measureScale, measureValues, storedRounds, topByTotal } from "./driver-measures";

const counts = (track: number) => ({ track, pit: 0, retirement: 0 });
const round = (number: number, values: Partial<DriverRound> & { made?: number; lost?: number } = {}): DriverRound => ({
  round: number,
  label: `Round ${number}`,
  team: "McLaren",
  qualifying: 3,
  grid: 3,
  finish: 2,
  status: "finished",
  lapOne: 0,
  passes: { made: counts(values.made ?? 2), lost: counts(values.lost ?? 1) },
  penalties: [],
  deletedLaps: 0,
  ...values,
});
const driver = (number: number, code: string, rounds: DriverRound[]): DriverSeason => ({ number, code, name: code, team: "McLaren", colour: "#f80", teams: ["McLaren"], rounds });
const slots = [1, 2, 3, 4, 5].map((number) => ({ round: number, label: `Round ${number}` }));

describe("driver measures round by round", () => {
  // Norris: every round but 4 (missed). Hirakawa: round 2 only. Round 3: no race stored for anyone.
  const norris = driver(1, "NOR", [round(1, { made: 3, lost: 0 }), round(2, { finish: null, status: "retired" }), round(3, { grid: null, finish: null, status: null, passes: null }), round(5, { made: 0, lost: 2, penalties: ["5 s"] })]);
  const hirakawa = driver(28, "HIR", [round(2, { made: 1, lost: 4 })]);
  const drivers = [norris, hirakawa];

  it("reads places as they are, a race not finished as a break", () => {
    expect(measureValues("finish", norris, slots, storedRounds("finish", drivers))).toEqual([2, null, null, null, 2]);
    expect(measureValues("qualifying", norris, slots, storedRounds("qualifying", drivers))).toEqual([3, 3, 3, null, 3]);
    // A status where a place should be (OpenF1's "RT") is no place.
    const odd = driver(6, "HAD", [round(1, { qualifying: "RT" as unknown as number })]);
    expect(measureValues("qualifying", odd, slots, storedRounds("qualifying", [odd]))).toEqual([null, null, null, null, null]);
  });

  it("adds totals up from the first race to the last, flat through a round missed, broken where nothing is stored", () => {
    const stored = storedRounds("passes", drivers);
    expect([...stored].sort()).toEqual([1, 2, 5]);
    expect(measureValues("passes", norris, slots, stored)).toEqual([3, 4, null, null, 2]);
    expect(measureValues("passes", hirakawa, slots, stored)).toEqual([null, -3, null, null, null]);
    expect(measureValues("penalties", norris, slots, storedRounds("penalties", drivers))).toEqual([0, 0, 0, null, 1]);
  });

  it("orders lines as asked, picks the highest totals, and fits the scale to them", () => {
    const lines = measureLines("passes", drivers, slots, ["28", "1"], ["1"]);
    expect(lines.map((line) => [line.id, line.dashed])).toEqual([["28", false], ["1", true]]);
    expect(topByTotal(lines, 1)).toEqual(["1"]);
    expect(measureScale("passes", lines)).toMatchObject({ top: 4, bottom: -4, zeroLine: true });
    expect(measureScale("finish", measureLines("finish", drivers, slots, [], []))).toMatchObject({ top: 1, bottom: 20 });
  });
});
