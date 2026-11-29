import { describe, expect, it } from "vitest";
import type { Driver, SessionResult, Stint } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { completeStints, seasonStrategy, stopsOf, strategyDigest, strategyText } from "./strategy";
import { stintLengthsText, stintLengthsTitle } from "./strategy-words";

const digestOf = (slug: string) =>
  strategyDigest(fixture<{ session_key: number }>(slug, "session"), fixture<Driver[]>(slug, "drivers"), fixture<SessionResult[]>(slug, "session_result"), fixture<Stint[]>(slug, "stints"));

describe("a race's tyre strategy (2026 Madrid)", () => {
  const madrid = digestOf("2026-madrid-race");

  it("lists drivers in finishing order, each with their stints", () => {
    expect(madrid.laps).toBe(57);
    expect(madrid.drivers[0]).toMatchObject({ code: "ANT", finish: 1 });
    const norris = madrid.drivers.find((driver) => driver.code === "NOR")!;
    expect(norris.stints).toEqual([
      { compound: "MEDIUM", from: 1, to: 15, ageAtStart: 0, redFlag: false },
      { compound: "HARD", from: 16, to: 57, ageAtStart: 0, redFlag: false },
    ]);
    expect(strategyText(norris.stints)).toBe("M–H");
  });

  it("covers every lap a finisher ran, without gaps or overlaps", () => {
    for (const driver of madrid.drivers.filter((candidate) => candidate.status === "finished" && candidate.stints.length)) {
      expect(driver.stints[0].from, driver.code).toBe(1);
      expect(driver.stints.at(-1)!.to, driver.code).toBe(driver.laps);
      for (let index = 1; index < driver.stints.length; index++) expect(driver.stints[index].from, driver.code).toBe(driver.stints[index - 1].to + 1);
    }
  });

  it("puts non-finishers after the finishers", () => {
    const firstNonFinisher = madrid.drivers.findIndex((driver) => driver.finish === null);
    expect(madrid.drivers.slice(firstNonFinisher).every((driver) => driver.finish === null)).toBe(true);
  });
});

describe("strategies through a season", () => {
  it("names the winner's strategy, the most common one and the typical stops", () => {
    const season = seasonStrategy([
      { round: 1, label: "Madring", strategy: digestOf("2026-madrid-race") },
      { round: 2, label: "Interlagos", strategy: null },
    ]);
    expect(season.rounds).toHaveLength(1);
    const [madrid] = season.rounds;
    expect(madrid.winner?.code).toBe("ANT");
    expect(madrid.common!.count).toBeGreaterThan(0);
    expect(madrid.common!.count).toBeLessThanOrEqual(madrid.common!.of);
    expect(madrid.stops).toBeGreaterThanOrEqual(1);
    // Norris: mediums for 15 laps, hards for 42. Every compound has a typical stint, and the longest is a full hard stint.
    expect(madrid.stintLengths.map((entry) => entry.compound)).toEqual(["SOFT", "MEDIUM", "HARD"].filter((compound) => madrid.stintLengths.some((entry) => entry.compound === compound)));
    expect(madrid.longest!.compound).toBe("HARD");
    expect(madrid.longest!.laps).toBeGreaterThanOrEqual(42);
    expect(stintLengthsText(madrid.stintLengths)).toMatch(/^([SMH] \d+)( · [SMH] \d+)*$/);
    expect(madrid.usedSets.of).toBe(madrid.strategy.drivers.flatMap((driver) => driver.stints).length);
    expect(madrid.usedSets.count).toBe(madrid.strategy.drivers.flatMap((driver) => driver.stints).filter((stint) => (stint.ageAtStart ?? 0) > 0).length);
  });

  it("closes an open last stint at the driver's final lap", () => {
    const digest = strategyDigest(
      { session_key: 1 },
      [{ driver_number: 1, name_acronym: "AAA", full_name: "A", first_name: null, last_name: null, team_name: "T", team_colour: "123456" }],
      [{ driver_number: 1, position: 1, dnf: false, dns: false, dsq: false, number_of_laps: 50, duration: null, gap_to_leader: null }],
      [
        { driver_number: 1, stint_number: 1, lap_start: 1, lap_end: null, compound: "SOFT", tyre_age_at_start: 3 },
        { driver_number: 1, stint_number: 2, lap_start: 21, lap_end: null, compound: "HARD", tyre_age_at_start: 0 },
      ],
    );
    expect(digest.drivers[0].stints).toEqual([
      { compound: "SOFT", from: 1, to: 20, ageAtStart: 3, redFlag: false },
      { compound: "HARD", from: 21, to: 50, ageAtStart: 0, redFlag: false },
    ]);
  });
});

describe("tyre changes under a red flag", () => {
  it("marks them, shows them with a slash, and doesn't count them as stops", () => {
    // Monaco 2026, as stored: Antonelli stopped on laps 37, 61 and 66, then changed tyres under the lap 68 red flag: the flag
    // at 14:35:07, in the pit lane for 2154.1 s, out at 15:12:12 (so in about 70 s after the flag).
    const driver = [{ driver_number: 12, name_acronym: "ANT", full_name: "Kimi ANTONELLI", first_name: "Kimi", last_name: "Antonelli", team_name: "Mercedes", team_colour: "00D7B6" }];
    const result = [{ driver_number: 12, position: 1, dnf: false, dns: false, dsq: false, number_of_laps: 78, duration: null, gap_to_leader: null }];
    const stint = (stint_number: number, compound: string, lap_start: number, lap_end: number) => ({ driver_number: 12, stint_number, lap_start, lap_end, compound, tyre_age_at_start: 0 });
    const pit = (lap_number: number, date: string, lane_duration: number) => ({ driver_number: 12, lap_number, date, lane_duration });
    const digest = strategyDigest(
      { session_key: 1 },
      driver,
      result,
      [stint(1, "MEDIUM", 1, 36), stint(2, "HARD", 37, 60), stint(3, "SOFT", 61, 65), stint(4, "SOFT", 66, 67), stint(5, "SOFT", 68, 78)],
      [pit(37, "2026-06-07T13:40:00Z", 24.1), pit(61, "2026-06-07T14:20:00Z", 26.8), pit(66, "2026-06-07T14:30:00Z", 20.7), pit(68, "2026-06-07T15:12:12Z", 2154.1)],
      [{ date: "2026-06-07T14:35:07Z", message: "RED FLAG - RACE SUSPENDED" } as never],
    );
    const stints = digest.drivers[0].stints;
    expect(stints.map((entry) => entry.redFlag)).toEqual([false, false, false, false, true]);
    expect(strategyText(stints)).toBe("M–H–S–S/S");
    expect(stopsOf(stints)).toBe(3);
  });

  it("also finds the stop when the stint starts the lap after the pit row's lap", () => {
    const driver = [{ driver_number: 1, name_acronym: "AAA", full_name: "A", first_name: null, last_name: null, team_name: "T", team_colour: "123456" }];
    const result = [{ driver_number: 1, position: 1, dnf: false, dns: false, dsq: false, number_of_laps: 50, duration: null, gap_to_leader: null }];
    const digest = strategyDigest(
      { session_key: 1 },
      driver,
      result,
      [{ driver_number: 1, stint_number: 1, lap_start: 1, lap_end: 20, compound: "MEDIUM", tyre_age_at_start: 0 }, { driver_number: 1, stint_number: 2, lap_start: 21, lap_end: 50, compound: "HARD", tyre_age_at_start: 0 }],
      // In on lap 20 under the red flag, out half an hour later.
      [{ driver_number: 1, lap_number: 20, date: "2026-06-07T15:10:00Z", lane_duration: 1800 }],
      [{ date: "2026-06-07T14:39:00Z", message: "RED FLAG - RACE SUSPENDED" } as never],
    );
    expect(digest.drivers[0].stints[1].redFlag).toBe(true);
  });

  it("doesn't mark a normal stop shortly before a red flag", () => {
    const driver = [{ driver_number: 1, name_acronym: "AAA", full_name: "A", first_name: null, last_name: null, team_name: "T", team_colour: "123456" }];
    const result = [{ driver_number: 1, position: 1, dnf: false, dns: false, dsq: false, number_of_laps: 50, duration: null, gap_to_leader: null }];
    const digest = strategyDigest(
      { session_key: 1 },
      driver,
      result,
      [{ driver_number: 1, stint_number: 1, lap_start: 1, lap_end: 20, compound: "MEDIUM", tyre_age_at_start: 0 }, { driver_number: 1, stint_number: 2, lap_start: 21, lap_end: 50, compound: "HARD", tyre_age_at_start: 0 }],
      [{ driver_number: 1, lap_number: 21, date: "2026-06-07T14:33:00Z", lane_duration: 22 }],
      [{ date: "2026-06-07T14:35:07Z", message: "RED FLAG - RACE SUSPENDED" } as never],
    );
    expect(digest.drivers[0].stints[1].redFlag).toBe(false);
  });
});

describe("complete stints", () => {
  it("leave out a non-finisher's last stint, cut short when they stopped", () => {
    const digest = digestOf("2026-madrid-race");
    const retired = digest.drivers.find((driver) => driver.status === "retired" && driver.stints.length)!;
    const mine = completeStints(digest).filter((stint) => stint.code === retired.code);
    expect(mine).toHaveLength(retired.stints.length - 1);
    expect(stintLengthsText([])).toBe("–");
    expect(stintLengthsText([{ compound: "MEDIUM", median: 14.5, count: 2 }, { compound: "HARD", median: 38, count: 9 }])).toBe("M 14 · H 38");
    expect(stintLengthsTitle([{ compound: "SOFT", median: 1, count: 1 }], (compound) => compound.toLowerCase())).toBe("soft: 1 laps typically, of 1 stint");
  });
});

