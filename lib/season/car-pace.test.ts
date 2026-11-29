import { describe, expect, it } from "vitest";
import type { Driver, SessionResult } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { bestTime, carPace, ceilingOf, gapPct, lapTime, lineSegments, median, qualifyingDigest, roundTicks, typicalGap, type QualifyingDigest } from "./car-pace";

const digest = (sessionKey: number, times: Record<string, (number | null)[]>): QualifyingDigest => ({
  version: 3,
  sessionKey,
  meetingKey: sessionKey,
  date: "2026-01-01T00:00:00Z",
  drivers: Object.entries(times).flatMap(([team, ts], teamIndex) => ts.map((best, index) => ({ number: teamIndex * 10 + index, code: `${team.slice(0, 2)}${index}`, team, colour: "#123456", best, position: null, phases: [best, null, null] }))),
});

describe("best qualifying time", () => {
  it("is the fastest of Q1, Q2 and Q3, and none for a car removed from the result", () => {
    expect(bestTime({ duration: [93.469, 92.873, 91.824], dsq: false, position: 1 })).toBe(91.824);
    expect(bestTime({ duration: [90.2, null, null], dsq: false, position: 18 })).toBe(90.2);
    expect(bestTime({ duration: null, dsq: false, position: 20 })).toBeNull();
    // Disqualified (2024 Dutch GP, Albon), or unclassified with times listed (2026 Miami, Hadjar).
    expect(bestTime({ duration: [70.653, null, null], dsq: true, position: 20 })).toBeNull();
    expect(bestTime({ duration: [null, 88.941, 88.789], dsq: false, position: null })).toBeNull();
  });
});

describe("car pace through a season", () => {
  it("measures each team's best car against the fastest, round by round", () => {
    const pace = carPace([
      { round: 1, label: "A", digest: digest(1, { Fast: [80, 80.2], Slow: [81, 81.5] }) },
      { round: 2, label: "B", digest: null }, // not stored: a gap, rounds still line up
      { round: 3, label: "C", digest: digest(3, { Fast: [91, null], Slow: [90, 92] }) },
    ]);
    expect(pace.rounds.map((round) => round.fastest)).toEqual([80, null, 90]);
    const fast = pace.teams.find((team) => team.team === "Fast")!;
    const slow = pace.teams.find((team) => team.team === "Slow")!;
    expect(fast.gaps[0]).toBe(0);
    expect(fast.gaps[1]).toBeNull();
    expect(fast.gaps[2]).toBeCloseTo((1 / 90) * 100, 9);
    expect(slow.gaps[0]).toBeCloseTo((1 / 80) * 100, 9);
    expect(slow.gaps[2]).toBe(0);
    expect([fast.fastest, slow.fastest]).toEqual([1, 1]);
    expect(fast.times).toEqual([80, null, 91]);
  });

  it("uses the median, so one wet session doesn't decide the order", () => {
    const rounds = [0, 1, 2, 3, 4].map((index) => ({ round: index + 1, label: `R${index}`, digest: digest(index, { A: [100], B: [index === 2 ? 115 : 100.5] }) }));
    const pace = carPace(rounds);
    expect(pace.teams.map((team) => team.team)).toEqual(["A", "B"]);
    expect(pace.teams[1].median).toBeCloseTo(0.5, 9);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it("chooses a shared scale that a single wet round doesn't stretch", () => {
    const gaps = [...Array.from({ length: 95 }, (_, index) => (index / 95) * 2), 13, 13.5, 14, 15, 16];
    expect(ceilingOf(gaps)).toBe(2);
    expect(ceilingOf([0.1, 0.2])).toBe(1.5);
  });

  it("reads a real session: the 2026 Spanish GP qualifying", () => {
    const slug = "2026-madrid-qualifying";
    const session = fixture<{ session_key: number; meeting_key: number; date_start: string }>(slug, "session");
    const digest = qualifyingDigest(session, fixture<Driver[]>(slug, "drivers"), fixture<SessionResult[]>(slug, "session_result"));
    const pace = carPace([{ round: 1, label: "Madring", digest: digest }]);
    // Pole: #1 with 1:31.824.
    expect(pace.rounds[0].fastest).toBe(91.824);
    expect(pace.teams[0].gaps[0]).toBe(0);
    expect(pace.teams.length).toBe(11);
    for (const team of pace.teams) expect(team.gaps[0] === null || team.gaps[0] >= 0).toBe(true);
  });

  it("reads a status code in place of a place as no place (2026 Singapore: Hadjar \"RT\", lap deleted, no time)", () => {
    const slug = "2026-madrid-qualifying";
    const session = fixture<{ session_key: number; meeting_key: number; date_start: string }>(slug, "session");
    const original = fixture<SessionResult[]>(slug, "session_result");
    const driver = original[0].driver_number;
    const results = original.map((result) => (result.driver_number === driver ? { ...result, position: "RT", duration: [null, null, null] } : result));
    const entry = qualifyingDigest(session, fixture<Driver[]>(slug, "drivers"), results).drivers.find((candidate) => candidate.number === driver);
    expect(entry).toMatchObject({ position: null, best: null, phases: [null, null, null] });
  });
});

describe("the large chart's scale", () => {
  it("uses round steps", () => {
    expect(roundTicks(2.5, 4)).toEqual([0, 0.5, 1, 1.5, 2, 2.5]);
    expect(roundTicks(4, 4)).toEqual([0, 1, 2, 3, 4]);
    expect(roundTicks(4.5, 4)).toEqual([0, 1, 2, 3, 4]);
    expect(roundTicks(1.5, 4)).toEqual([0, 0.5, 1, 1.5]);
  });
});

describe("car pace in words", () => {
  it("formats gaps, lap times and a team's season", () => {
    expect(gapPct(0.256)).toBe("0.26%");
    expect(gapPct(1.24)).toBe("1.2%");
    expect(lapTime(91.824)).toBe("1:31.824");
    expect(lapTime(68.9)).toBe("1:08.900");
    expect(typicalGap({ median: 0 })).toBe("typically fastest");
    expect(typicalGap({ median: 0.37 })).toBe("typically 0.37% back");
    expect(typicalGap({ median: null })).toBe("no times");
  });

  it("breaks a line where a round is missing", () => {
    expect(lineSegments([1, 2, null, 3], (index) => index * 10, (value) => value)).toEqual(["0.0,1.0 10.0,2.0", "30.0,3.0"]);
  });
});
