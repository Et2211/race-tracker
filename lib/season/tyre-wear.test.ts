import { describe, expect, it } from "vitest";
import type { Driver, SessionResult, Stint } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { raceFixture } from "@/test/season-fixtures";
import type { RaceDigest } from "./race-digest";
import { strategyDigest, type StrategyDigest } from "./strategy";
import { MIN_STINT_LAPS, medianSlope, stintTrends, tyreWear } from "./tyre-wear";
import { measuredText, signedHundredths, signedThousandths, wearRange } from "./tyre-wear-words";

const slug = "2026-madrid-race";
const madridStrategy = strategyDigest(fixture<{ session_key: number }>(slug, "session"), fixture<Driver[]>(slug, "drivers"), fixture<SessionResult[]>(slug, "session_result"), fixture<Stint[]>(slug, "stints"));
const madridRace = raceFixture(slug);

describe("a stint's lap time trend", () => {
  it("is the median of the slopes between laps, so one slow lap doesn't tilt it", () => {
    const steady = Array.from({ length: 10 }, (_, index) => ({ lap: index + 1, time: 90 + index * 0.05 }));
    expect(medianSlope(steady)).toBeCloseTo(0.05, 6);
    const withTraffic = steady.map((lap) => (lap.lap === 9 ? { ...lap, time: lap.time + 2 } : lap));
    expect(medianSlope(withTraffic)).toBeCloseTo(0.05, 6);
    expect(medianSlope([{ lap: 1, time: 90 }])).toBeNull();
  });

  it("is measured on each slick stint with enough clean laps (2026 Madrid)", () => {
    const trends = stintTrends(madridRace, madridStrategy);
    expect(trends.length).toBeGreaterThan(10);
    for (const trend of trends) {
      expect(trend.laps).toBeGreaterThanOrEqual(MIN_STINT_LAPS);
      expect(["SOFT", "MEDIUM", "HARD"]).toContain(trend.compound);
      // Plausible: lap times move by well under half a second a lap through a stint.
      expect(Math.abs(trend.slope)).toBeLessThan(0.5);
    }
    // Norris's hards, laps 16–57: a long stint, counted from lap 17.
    const norris = trends.find((trend) => trend.code === "NOR" && trend.compound === "HARD")!;
    expect(norris.from).toBe(16);
    expect(norris.laps).toBeLessThanOrEqual(41);
  });
});

describe("tyre wear through a season", () => {
  const driver = (number: number, team: string) => ({ number, code: `D${number}`, name: `Driver ${number}`, team, colour: "#123456" });
  /** A race where each driver ran one 20-lap stint on `compound`, getting slower by their own rate a lap. */
  const race = (compound: string, rates: Record<number, [string, number]>): { race: RaceDigest; strategy: StrategyDigest } => ({
    race: {
      version: 3,
      sessionKey: 1,
      meetingKey: 1,
      date: "",
      drivers: Object.entries(rates).map(([number, [team, rate]]) => ({
        ...driver(Number(number), team),
        position: 1,
        status: "finished",
        laps: 20,
        clean: Object.fromEntries(Array.from({ length: 18 }, (_, index) => [index + 3, { time: 90 + (index + 3) * rate, compound }])),
        grid: 1,
        lapOne: 1,
        passes: { made: { track: 0, pit: 0, retirement: 0 }, lost: { track: 0, pit: 0, retirement: 0 } },
      })) as RaceDigest["drivers"],
    },
    strategy: {
      version: 4,
      sessionKey: 1,
      laps: 20,
      drivers: Object.entries(rates).map(([number, [team]]) => ({
        ...driver(Number(number), team),
        finish: 1,
        status: "finished",
        laps: 20,
        stints: [{ compound, from: 1, to: 20, ageAtStart: 0, redFlag: false }],
      })),
    },
  });

  it("takes each race's typical stint per compound, the season's typical race, and each team against the field", () => {
    const first = race("SOFT", { 1: ["Kind", 0.04], 2: ["Kind", 0.05], 3: ["Hard on tyres", 0.1], 4: ["Hard on tyres", 0.12] });
    const second = race("HARD", { 1: ["Kind", 0.0], 2: ["Kind", 0.01], 3: ["Hard on tyres", 0.03], 4: ["Hard on tyres", 0.03] });
    const wet = race("INTERMEDIATE", { 1: ["Kind", 0.5], 2: ["Kind", 0.5], 3: ["Hard on tyres", 0.5] });
    const season = tyreWear([
      { round: 1, label: "One", ...first },
      { round: 2, label: "Two", ...second },
      { round: 3, label: "Wet", ...wet },
      { round: 4, label: "Not stored", race: null, strategy: null },
    ]);
    expect(season.races.map((entry) => entry.label)).toEqual(["One", "Two"]);
    expect(season.races[0].compounds.SOFT!.slope).toBeCloseTo(0.075, 6);
    expect(season.races[0].compounds.SOFT!.stints).toBe(4);
    expect(season.season.SOFT).toMatchObject({ races: 1 });
    expect(season.season.HARD!.slope).toBeCloseTo(0.02, 6);
    expect(season.season.MEDIUM).toBeUndefined();
    expect(season.teams.map((team) => team.team)).toEqual(["Kind", "Hard on tyres"]);
    expect(season.teams[0].stints).toBe(4);
    expect(season.teams[0].vsField).toBeLessThan(0);
  });

  it("needs three stints for a race's figure", () => {
    const season = tyreWear([{ round: 1, label: "One", ...race("SOFT", { 1: ["A", 0.05], 2: ["B", 0.06] }) }]);
    expect(season.races).toEqual([]);
    expect(season.teams).toEqual([]);
  });
});

describe("tyre wear in words", () => {
  it("adds the fuel effect as a range", () => {
    expect(wearRange(0.05)).toBe("0.08–0.11 s");
    expect(wearRange(-0.04)).toBe("−0.01 to 0.02 s");
    expect(wearRange(-0.1)).toBe("−0.07 to −0.04 s");
    expect(wearRange(null)).toBe("–");
  });
  it("signs differences and trends", () => {
    expect(signedHundredths(0.021)).toBe("+0.02 s");
    expect(signedHundredths(-0.014)).toBe("−0.01 s");
    expect(signedHundredths(0.001)).toBe("0.00 s");
    expect(measuredText(-0.02)).toBe("−0.02 s a lap");
    expect(signedThousandths(-0.0084)).toBe("−0.008 s");
    expect(signedThousandths(0.0004)).toBe("0.000 s");
  });
});
