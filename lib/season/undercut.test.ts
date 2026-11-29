import { describe, expect, it } from "vitest";
import type { Driver, Lap, PitRow, RaceControl } from "@/lib/openf1/types";
import { fixture, raceControl } from "@/test/fixtures";
import { seasonUndercuts, undercutDigest } from "./undercut";

const slug = "2026-madrid-race";

describe("undercuts and overcuts in a race", () => {
  it("finds the close pairs that stopped a few laps apart under green flags (2026 Madrid)", () => {
    const digest = undercutDigest({ session_key: 1 }, fixture<Driver[]>(slug, "drivers"), fixture<Lap[]>(slug, "laps"), fixture<PitRow[]>(slug, "pit"), raceControl(slug));
    // Ten cars stopped under the lap 14 VSC, which doesn't count; Piastri's undercut on Lawson (laps 42 and 44) is the one green-flag pair.
    expect(digest.battles).toHaveLength(1);
    expect(digest.battles[0]).toMatchObject({ first: { code: "PIA", lap: 42 }, second: { code: "LAW", lap: 44 }, kind: "undercut", worked: false });
    expect(digest.battles[0].before).toBeCloseTo(0.55, 1);
  });

  // Two cars on 90 s laps from 12:00:00; car 2 starts `offset` seconds behind car 1.
  const drivers = [1, 2].map((number) => ({ driver_number: number, name_acronym: `D${number}`, full_name: "", first_name: null, last_name: null, team_name: `Team ${number}`, team_colour: "123456" }));
  const lapsOf = (number: number, offset: number, slower: Record<number, number>) =>
    Array.from({ length: 30 }, (_, index) => {
      const lap = index + 1;
      const before = Array.from({ length: index }, (__, earlier) => 90 + (slower[earlier + 1] ?? 0)).reduce((sum, time) => sum + time, 0);
      return { driver_number: number, lap_number: lap, date_start: new Date(Date.UTC(2026, 0, 1, 12) + (before + offset) * 1000).toISOString(), lap_duration: 90 + (slower[lap] ?? 0) } as Lap;
    });
  const pit = (number: number, lap: number) => ({ driver_number: number, lap_number: lap, date: "", lane_duration: 22 });

  it("calls an undercut that worked: the car behind stopped first and came out ahead", () => {
    // Car 2, 1 s behind, stops on lap 10 (in-lap +2 s, out-lap +18 s, then 1.5 s a lap quicker on new tyres); car 1 stops on lap 12.
    const laps = [...lapsOf(1, 0, { 12: 2, 13: 18 }), ...lapsOf(2, 1, { 10: 2, 11: 18, 12: -1.5, 13: -1.5 })];
    const digest = undercutDigest({ session_key: 1 }, drivers, laps, [pit(2, 10), pit(1, 12)], []);
    expect(digest.battles).toHaveLength(1);
    const [battle] = digest.battles;
    expect(battle).toMatchObject({ first: { number: 2, lap: 10 }, second: { number: 1, lap: 12 }, kind: "undercut", worked: true });
    expect(battle.before).toBeCloseTo(1, 6);
    expect(battle.after).toBeCloseTo(-2, 6);
    expect(battle.gained).toBeCloseTo(3, 6);
  });

  it("leaves out pairs too far apart, stops too far apart, and stops under a safety car", () => {
    const far = undercutDigest({ session_key: 1 }, drivers, [...lapsOf(1, 0, {}), ...lapsOf(2, 5, {})], [pit(2, 10), pit(1, 12)], []);
    expect(far.battles).toEqual([]);
    const late = undercutDigest({ session_key: 1 }, drivers, [...lapsOf(1, 0, {}), ...lapsOf(2, 1, {})], [pit(2, 10), pit(1, 20)], []);
    expect(late.battles).toEqual([]);
    const safetyCar = [
      { date: "2026-01-01T12:16:00Z", category: "SafetyCar", message: "SAFETY CAR DEPLOYED", flag: null, scope: "Track" },
      { date: "2026-01-01T12:20:00Z", category: "Flag", message: "GREEN LIGHT - PIT EXIT OPEN", flag: "GREEN", scope: "Track" },
    ] as RaceControl[];
    const neutralised = undercutDigest({ session_key: 1 }, drivers, [...lapsOf(1, 0, {}), ...lapsOf(2, 1, {})], [pit(2, 10), pit(1, 12)], safetyCar);
    expect(neutralised.battles).toEqual([]);
  });
});

describe("undercuts through a season", () => {
  it("tallies by race and by team, crediting the car that was behind", () => {
    const car = (number: number, team: string, lap: number) => ({ number, code: `D${number}`, team, colour: "#123456", lap });
    const season = seasonUndercuts([
      {
        round: 1,
        label: "One",
        undercuts: {
          version: 1,
          sessionKey: 1,
          battles: [
            { first: car(2, "B", 10), second: car(1, "A", 12), before: 1, after: -2, kind: "undercut", worked: true, gained: 3 },
            { first: car(1, "A", 20), second: car(2, "B", 22), before: -1, after: 0.5, kind: "overcut", worked: true, gained: -1.5 },
          ],
        },
      },
      { round: 2, label: "Two", undercuts: null },
    ]);
    expect(season.races).toHaveLength(1);
    expect(season.undercut).toEqual({ tried: 1, worked: 1 });
    expect(season.overcut).toEqual({ tried: 1, worked: 1 });
    expect(season.gained).toBeCloseTo(0.75, 6);
    const teamB = season.teams.find((team) => team.team === "B")!;
    expect(teamB.undercut).toEqual({ tried: 1, worked: 1 });
    expect(teamB.overcut).toEqual({ tried: 1, worked: 1 });
    expect(season.teams.find((team) => team.team === "A")).toBeUndefined();
  });
});
