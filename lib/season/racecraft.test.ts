import { describe, expect, it } from "vitest";
import { fixture } from "@/test/fixtures";
import { raceFixture, raceInputFixture } from "@/test/season-fixtures";
import { racePasses, type RaceDigest } from "./race-digest";
import { netTrack, racecraft } from "./racecraft";

describe("racecraft in a race digest (2026 Madrid)", () => {
  const digest = raceFixture("2026-madrid-race");
  const entry = (number: number) => digest.drivers.find((driver) => driver.number === number)!;

  it("finds every pass once, as a place made by one car and lost by another", () => {
    const passes = racePasses(raceInputFixture("2026-madrid-race"));
    // OpenF1 lists 123 overtakes; the pass finder matches 120 of them (three in the lap-1 scramble arrive split).
    const official = fixture<unknown[]>("2026-madrid-race", "overtakes").length;
    expect(passes.length).toBeGreaterThanOrEqual(120);
    expect(passes.length).toBeLessThanOrEqual(official);
    const total = (side: "made" | "lost") => digest.drivers.reduce((sum, driver) => sum + driver.passes[side].track + driver.passes[side].pit + driver.passes[side].retirement, 0);
    expect(total("made")).toBe(passes.length);
    expect(total("lost")).toBe(passes.length);
  });

  it("knows the grid and the order after lap 1", () => {
    expect(entry(1).grid).toBe(1); // Norris on pole
    for (const driver of digest.drivers.filter((candidate) => candidate.status !== "did not start")) {
      expect(driver.grid).toBeGreaterThanOrEqual(1);
      expect(driver.grid).toBeLessThanOrEqual(digest.drivers.length);
    }
    const afterLapOne = digest.drivers.map((driver) => driver.lapOne).filter((place): place is number => place !== null);
    expect(new Set(afterLapOne).size).toBe(afterLapOne.length); // no two cars in one place
  });

  it("counts places lost to a retiring car's last lap as from a retirement", () => {
    // #18 broke down on its final lap, and #77 went by: a place from a retirement, not a pass.
    expect(entry(18).status).toBe("retired");
    expect(entry(18).passes.lost.retirement).toBeGreaterThan(0);
    expect(entry(77).passes.made.retirement).toBeGreaterThan(0);
    expect(digest.drivers.reduce((sum, driver) => sum + driver.passes.made.retirement, 0)).toBe(digest.drivers.reduce((sum, driver) => sum + driver.passes.lost.retirement, 0));
  });
});

describe("racecraft through a season", () => {
  const counts = (track: number, pit = 0, retirement = 0) => ({ track, pit, retirement });
  const race = (drivers: Partial<RaceDigest["drivers"][number]>[]): RaceDigest => ({
    version: 2,
    sessionKey: 1,
    meetingKey: 1,
    date: "",
    drivers: drivers.map((driver) => ({ number: 1, code: "AAA", name: "A Driver", team: "T", colour: "#123456", position: 1, status: "finished", laps: 50, clean: {}, grid: 1, lapOne: 1, passes: { made: counts(0), lost: counts(0) }, ...driver })),
  });

  it("adds up each driver's races, skips races they didn't start, and ranks by net passes on track", () => {
    const season = racecraft([
      { round: 1, label: "A", race: race([{ number: 1, code: "ONE", grid: 5, lapOne: 2, passes: { made: counts(3, 1), lost: counts(1) } }, { number: 2, code: "TWO", grid: 2, lapOne: 5, passes: { made: counts(1), lost: counts(3, 0, 1) } }]) },
      { round: 2, label: "B", race: null },
      { round: 3, label: "C", race: race([{ number: 1, code: "ONE", grid: 3, lapOne: null, passes: { made: counts(2), lost: counts(0) } }, { number: 2, code: "TWO", status: "did not start", grid: null, lapOne: null }]) },
    ]);
    expect(season.drivers.map((driver) => driver.code)).toEqual(["ONE", "TWO"]);
    const [one, two] = season.drivers;
    expect(one).toMatchObject({ races: 2, lapOne: { races: 1, gained: 3 }, made: counts(5, 1), lost: counts(1) });
    expect(netTrack(one)).toBe(4);
    expect(one.rounds.map((round) => round.round)).toEqual([1, 3]);
    expect(two).toMatchObject({ races: 1, lapOne: { races: 1, gained: -3 }, lost: counts(3, 0, 1) });
  });

  it("covers every driver who started in two real races", () => {
    const season = racecraft([
      { round: 1, label: "Madring", race: raceFixture("2026-madrid-race") },
      { round: 2, label: "Interlagos", race: raceFixture("2026-sao-paulo-race") },
    ]);
    expect(season.drivers.length).toBeGreaterThanOrEqual(20);
    const net = season.drivers.reduce((sum, driver) => sum + netTrack(driver), 0);
    expect(net).toBe(0); // every pass on track is one place made and one lost
  });
});
