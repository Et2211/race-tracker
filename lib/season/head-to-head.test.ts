import { describe, expect, it } from "vitest";
import type { Driver, Lap, PitRow, SessionResult, Stint } from "@/lib/openf1/types";
import { fixture, raceControl } from "@/test/fixtures";
import { qualifyingDigest, type QualifyingDigest } from "./car-pace";
import { headToHead, MIN_SHARED_LAPS, qualifyingDuel, raceDuel } from "./head-to-head";
import { raceDigest, type RaceDigest } from "./race-digest";

const qualifyingFixture = (slug: string) =>
  qualifyingDigest(fixture<{ session_key: number; meeting_key: number; date_start: string }>(slug, "session"), fixture<Driver[]>(slug, "drivers"), fixture<SessionResult[]>(slug, "session_result"));

function raceFixture(slug: string): RaceDigest {
  const laps = fixture<Lap[]>(slug, "laps");
  const ends = laps.filter((lap) => lap.date_start && lap.lap_duration !== null).map((lap) => Date.parse(lap.date_start!) + lap.lap_duration! * 1000);
  return raceDigest({
    session: fixture<{ session_key: number; meeting_key: number; date_start: string }>(slug, "session"),
    drivers: fixture<Driver[]>(slug, "drivers"),
    results: fixture<SessionResult[]>(slug, "session_result"),
    laps,
    stints: fixture<Stint[]>(slug, "stints"),
    raceControl: raceControl(slug),
    pits: fixture<PitRow[]>(slug, "pit"),
    span: { start: Math.min(...ends), end: Math.max(...ends) },
  });
}

type QualifyingEntry = QualifyingDigest["drivers"][number];
const qualifier = (number: number, team: string, position: number | null, phases: [number | null, number | null, number | null]): QualifyingEntry => ({
  number,
  code: `D${number}`,
  team,
  colour: "#123456",
  best: Math.min(...phases.filter((time): time is number => time !== null)),
  position,
  phases,
});
type RaceEntry = RaceDigest["drivers"][number];
const racer = (number: number, team: string, position: number | null, clean: RaceEntry["clean"], status: RaceEntry["status"] = position === null ? "retired" : "finished"): RaceEntry => ({
  number,
  code: `D${number}`,
  team,
  colour: "#123456",
  position,
  status,
  laps: 50,
  clean,
});

describe("qualifying head-to-head", () => {
  it("compares the last phase both reached (2026 Madrid)", () => {
    const madrid = qualifyingFixture("2026-madrid-qualifying");
    const entry = (number: number) => madrid.drivers.find((driver) => driver.number === number)!;
    const mclaren = qualifyingDuel(1, "Madring", entry(1), entry(81));
    expect(mclaren).toMatchObject({ ahead: 1, phase: 3 });
    expect(mclaren.gap).toBeCloseTo(0.47, 3);
    // Hamilton out-qualified Leclerc by six thousandths: a negative gap from Leclerc's side.
    const ferrari = qualifyingDuel(1, "Madring", entry(16), entry(44));
    expect(ferrari.ahead).toBe(44);
    expect(ferrari.gap).toBeCloseTo(-0.006, 3);
  });

  it("uses an earlier phase when one was knocked out, and no gap when one was removed", () => {
    const knockedOut = qualifyingDuel(1, "A", qualifier(1, "T", 3, [80, 79.5, 79]), qualifier(2, "T", 14, [80.2, 79.9, null]));
    expect(knockedOut).toMatchObject({ ahead: 1, phase: 2 });
    expect(knockedOut.gap).toBeCloseTo(0.4, 6);
    expect(knockedOut.gapPct).toBeCloseTo((0.4 / 79.5) * 100, 6);
    expect(qualifyingDuel(1, "A", qualifier(1, "T", null, [null, null, null]), qualifier(2, "T", 18, [81, null, null]))).toMatchObject({ ahead: 2, phase: null, gap: null });
  });
});

describe("race head-to-head", () => {
  it("counts finishing order and the pace gap on laps both ran clean on the same tyres (2026 Madrid)", () => {
    const madrid = raceFixture("2026-madrid-race");
    const entry = (number: number) => madrid.drivers.find((driver) => driver.number === number)!;
    const mclaren = raceDuel(1, "Madring", entry(1), entry(81));
    expect(mclaren).toMatchObject({ ahead: 1, statuses: ["finished", "finished"] });
    // Piastri started on hards, Norris on mediums: only laps 17-42, both on hards, are compared.
    expect(mclaren.sharedLaps).toBeGreaterThanOrEqual(MIN_SHARED_LAPS);
    expect(mclaren.sharedLaps).toBeLessThanOrEqual(26);
    expect(mclaren.paceGap!).toBeGreaterThan(0); // Norris quicker
    expect(mclaren.paceGap!).toBeLessThan(1.3);
    // Hamilton retired after six laps: Leclerc is ahead, with too few shared laps for a pace gap.
    const ferrari = raceDuel(1, "Madring", entry(16), entry(44));
    expect(ferrari).toMatchObject({ ahead: 16, statuses: ["finished", "retired"], paceGap: null });
    expect(ferrari.sharedLaps).toBeLessThan(MIN_SHARED_LAPS);
  });

  it("keeps only clean, undeleted laps in the digest", () => {
    const madrid = raceFixture("2026-madrid-race");
    const norris = madrid.drivers.find((driver) => driver.number === 1)!;
    expect(norris.clean[1]).toBeUndefined(); // the standing start
    expect(Object.keys(norris.clean).length).toBeGreaterThan(30);
    expect(Object.keys(norris.clean).length).toBeLessThan(57);
  });

  it("takes the median per-lap difference, from the first driver's side, on matching tyres", () => {
    const laps = (base: number) => Object.fromEntries(Array.from({ length: 10 }, (_, index) => [index + 2, { time: base + index * 0.01, compound: "MEDIUM" }]));
    const duel = raceDuel(1, "A", racer(1, "T", 4, laps(90)), racer(2, "T", 7, laps(90.3)));
    expect(duel.paceGap).toBeCloseTo(0.3, 6);
    expect(duel.sharedLaps).toBe(10);
    expect(raceDuel(1, "A", racer(1, "T", null, {}), racer(2, "T", null, {}))).toMatchObject({ ahead: null, paceGap: null });
    const hard = Object.fromEntries(Object.entries(laps(90.3)).map(([lap, entry]) => [lap, { ...entry, compound: "HARD" }]));
    expect(raceDuel(1, "A", racer(1, "T", 4, laps(90)), racer(2, "T", 7, hard))).toMatchObject({ sharedLaps: 0, paceGap: null });
    const unknown = Object.fromEntries(Object.entries(laps(90.3)).map(([lap, entry]) => [lap, { ...entry, compound: null }]));
    expect(raceDuel(1, "A", racer(1, "T", 4, laps(90)), racer(2, "T", 7, unknown)).sharedLaps).toBe(10);
  });
});

describe("a season of head-to-heads", () => {
  it("tallies each pairing and keeps a mid-season swap as its own pairing", () => {
    const quali = (drivers: QualifyingEntry[]): QualifyingDigest => ({ version: 2, sessionKey: 1, meetingKey: 1, date: "", drivers });
    const race = (drivers: RaceEntry[]): RaceDigest => ({ version: 1, sessionKey: 2, meetingKey: 1, date: "", drivers });
    const result = headToHead([
      { round: 1, label: "A", qualifying: quali([qualifier(1, "T", 1, [80, 79, 78]), qualifier(2, "T", 2, [80.5, 79.4, 78.3])]), race: race([racer(1, "T", 2, {}), racer(2, "T", 1, {})]) },
      { round: 2, label: "B", qualifying: quali([qualifier(1, "T", 3, [80, 79, 78.2]), qualifier(2, "T", 2, [80, 79, 78.1])]), race: null },
      { round: 3, label: "C", qualifying: quali([qualifier(1, "T", 5, [80, 79, 78]), qualifier(9, "T", 9, [80, 79.6, null])]), race: null },
    ]);
    expect(result.pairings.map((pairing) => pairing.drivers.map((driver) => driver.number))).toEqual([[1, 2], [1, 9]]);
    const regular = result.pairings[0];
    expect(regular.score).toEqual({ qualifying: [1, 1], race: [0, 1] });
    expect(regular.qualifyingGap).toBeCloseTo((0.3 - 0.1) / 2, 6);
    expect(result.pairings[1].qualifying).toHaveLength(1);
  });

  it("finds every team's pair in two real races", () => {
    const result = headToHead([
      { round: 1, label: "Madring", qualifying: qualifyingFixture("2026-madrid-qualifying"), race: raceFixture("2026-madrid-race") },
      { round: 2, label: "Interlagos", qualifying: qualifyingFixture("2026-sao-paulo-qualifying"), race: raceFixture("2026-sao-paulo-race") },
    ]);
    expect(result.pairings.length).toBeGreaterThanOrEqual(10);
    for (const pairing of result.pairings) {
      expect(pairing.score.qualifying[0] + pairing.score.qualifying[1]).toBeLessThanOrEqual(pairing.qualifying.length);
      expect(pairing.score.race[0] + pairing.score.race[1]).toBeLessThanOrEqual(pairing.race.length);
    }
    const mclaren = result.pairings.find((pairing) => pairing.team === "McLaren")!;
    expect(mclaren.drivers.map((driver) => driver.code)).toEqual(["NOR", "PIA"]);
  });
});
