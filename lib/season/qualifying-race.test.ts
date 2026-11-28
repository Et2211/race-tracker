import { describe, expect, it } from "vitest";
import { qualifyingFixture, raceFixture } from "@/test/season-fixtures";
import type { QualifyingDigest } from "./car-pace";
import { qualifyingRace } from "./qualifying-race";
import type { RaceDigest } from "./race-digest";

type QualifyingEntry = QualifyingDigest["drivers"][number];
type RaceEntry = RaceDigest["drivers"][number];
const qualifier = (number: number, position: number | null): QualifyingEntry => ({ number, code: `D${number}`, team: "T", colour: "#123456", best: null, position, phases: [null, null, null] });
const racer = (number: number, grid: number | null, position: number | null, status: RaceEntry["status"] = position === null ? "retired" : "finished"): RaceEntry => ({
  number,
  code: `D${number}`,
  name: `Driver ${number}`,
  team: "T",
  colour: "#123456",
  position,
  status,
  laps: 50,
  clean: {},
  grid,
  lapOne: null,
  passes: { made: { track: 0, pit: 0, retirement: 0 }, lost: { track: 0, pit: 0, retirement: 0 } },
});
const quali = (drivers: QualifyingEntry[]): QualifyingDigest => ({ version: 2, sessionKey: 1, meetingKey: 1, date: "", drivers });
const race = (drivers: RaceEntry[]): RaceDigest => ({ version: 3, sessionKey: 2, meetingKey: 1, date: "", drivers });

describe("qualifying against the race", () => {
  it("averages qualifying, grid and finish, and counts retirements apart", () => {
    const season = qualifyingRace([
      { qualifying: quali([qualifier(1, 2), qualifier(2, 5)]), race: race([racer(1, 2, 1), racer(2, 5, null)]) },
      { qualifying: quali([qualifier(1, 4), qualifier(2, null)]), race: race([racer(1, 7, 3), racer(2, 20, 9)]) }, // 1 took a grid penalty
      { qualifying: null, race: race([racer(1, 3, 2), racer(2, null, null, "did not start")]) },
    ]);
    const [one, two] = season.drivers;
    expect(one).toMatchObject({ number: 1, qualifying: { count: 2, average: 3 }, grid: { count: 3, average: 4 }, finish: { count: 3, average: 2 }, retirements: 0 });
    expect(one.gained.average).toBeCloseTo((1 + 4 + 1) / 3, 6);
    // 2: no qualifying position once, retired once, didn't start once (not a retirement).
    expect(two).toMatchObject({ number: 2, qualifying: { count: 1, average: 5 }, grid: { count: 2, average: 12.5 }, finish: { count: 1, average: 9 }, gained: { count: 1, average: 11 }, retirements: 1 });
  });

  it("puts drivers with no finish last", () => {
    const season = qualifyingRace([{ qualifying: quali([qualifier(1, 1), qualifier(2, 2)]), race: race([racer(1, 1, null), racer(2, 2, 5)]) }]);
    expect(season.drivers.map((driver) => driver.number)).toEqual([2, 1]);
    expect(season.drivers[1].finish.average).toBeNull();
  });

  it("reads two real weekends", () => {
    const season = qualifyingRace([
      { qualifying: qualifyingFixture("2026-madrid-qualifying"), race: raceFixture("2026-madrid-race") },
      { qualifying: qualifyingFixture("2026-sao-paulo-qualifying"), race: raceFixture("2026-sao-paulo-race") },
    ]);
    const norris = season.drivers.find((driver) => driver.code === "NOR")!;
    expect(norris.qualifying.count).toBe(2);
    // Madrid: pole, started first, finished third.
    const madrid = qualifyingRace([{ qualifying: qualifyingFixture("2026-madrid-qualifying"), race: raceFixture("2026-madrid-race") }]).drivers.find((driver) => driver.code === "NOR")!;
    expect(madrid).toMatchObject({ qualifying: { average: 1 }, grid: { average: 1 }, finish: { average: 3 }, gained: { average: -2 } });
    // Hamilton retired in Madrid.
    expect(season.drivers.find((driver) => driver.code === "HAM")!.retirements).toBeGreaterThanOrEqual(1);
  });
});
