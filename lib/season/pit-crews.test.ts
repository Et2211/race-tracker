import { describe, expect, it } from "vitest";
import type { Driver, PitRow } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { pitCrews, pitDigest, type PitDigest } from "./pit-crews";

const digestOf = (slug: string) => pitDigest(fixture<{ session_key: number }>(slug, "session"), fixture<Driver[]>(slug, "drivers"), fixture<PitRow[]>(slug, "pit"));

describe("a race's pit stops", () => {
  it("keeps every stop, with its pit lane and stationary time where given (2026 Madrid)", () => {
    const madrid = digestOf("2026-madrid-race");
    expect(madrid.stops).toHaveLength(fixture<PitRow[]>("2026-madrid-race", "pit").length);
    const antonelli = madrid.stops.find((stop) => stop.driver === 12 && stop.lap === 14)!;
    expect(antonelli).toMatchObject({ code: "ANT", team: "Mercedes", lane: 31.843, stationary: 3 });
    // 21 of the 25 stops have a stationary time.
    expect(madrid.stops.filter((stop) => stop.stationary !== null)).toHaveLength(21);
  });
});

describe("pit crews through a season", () => {
  const stop = (team: string, code: string, lane: number | null, stationary: number | null) => ({ driver: 1, code, team, colour: "#123456", lap: 10, lane, stationary });
  const race = (stops: PitDigest["stops"]): PitDigest => ({ version: 1, sessionKey: 1, stops });

  it("takes medians and the best stop, ranks by stationary time, and measures the pit lane against the field", () => {
    const season = pitCrews([
      // Race A's median lane time is 23 s; race B's 24 s.
      { round: 1, label: "A", pits: race([stop("Quick", "QQQ", 22, 2.1), stop("Quick", "QQQ", 60, 9.8), stop("Slow", "SSS", 23, 3.4)]) },
      { round: 2, label: "B", pits: race([stop("Quick", "QQR", 21.5, 2.3), stop("Slow", "SSS", 24, null), stop("None", "NNN", 25, null)]) },
    ]);
    expect(season.teams.map((team) => team.team)).toEqual(["Quick", "Slow", "None"]);
    const [quick, slow, none] = season.teams;
    // A penalty served at a stop (60 s lane, 9.8 s stationary) doesn't move the medians.
    // Quick's lane times against each race's median: −1, +37 (the penalty), −2.5: typically −1 s.
    expect(quick).toMatchObject({ stops: 3, lane: { count: 3, median: -1 }, stationary: { count: 3, median: 2.3 } });
    expect(quick.stationary.best).toEqual({ seconds: 2.1, code: "QQQ", round: 1, label: "A" });
    expect(slow).toMatchObject({ stops: 2, stationary: { count: 1, median: 3.4 } });
    expect(none).toMatchObject({ stops: 1, stationary: { count: 0, median: null, best: null } });
  });

  it("covers every team in two real races", () => {
    const season = pitCrews([
      { round: 1, label: "Madring", pits: digestOf("2026-madrid-race") },
      { round: 2, label: "Interlagos", pits: digestOf("2026-sao-paulo-race") },
    ]);
    expect(season.teams.length).toBeGreaterThanOrEqual(10);
    expect(season.teams.reduce((sum, team) => sum + team.stops, 0)).toBe(25 + 58);
    // Aston Martin, recomputed by hand from the two races' pit rows: Alonso's three long stops
    // (14.7, 13.1 and 13.0 s stationary) are most of the team's, so its typical stop is long.
    const aston = season.teams.find((team) => team.team === "Aston Martin")!;
    expect(aston).toMatchObject({ stops: 6, stationary: { count: 5, median: 13 } }); // 2.7, 3.0, 13.0, 13.1, 14.7
    expect(aston.lane.count).toBe(6);
    expect(season.teams.at(-1)!.team).toBe(season.teams.filter((team) => team.stationary.median !== null).at(-1)!.team);
  });
});
