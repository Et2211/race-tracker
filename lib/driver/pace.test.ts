import { describe, expect, it } from "vitest";
import type { Lap, PitRow, Stint } from "@/lib/openf1/types";
import { fixture, raceControl } from "@/test/fixtures";
import { driverPace, neutralisedPeriods } from "./pace";

// 2026 Spanish GP race: a VSC on laps 14–15, when most of the field pitted.
const slug = "2026-madrid-race";
const rc = raceControl(slug);
const laps = fixture<Lap[]>(slug, "laps");
const stints = fixture<Stint[]>(slug, "stints");
const pits = fixture<PitRow[]>(slug, "pit");
const neutral = neutralisedPeriods(rc);
const at = (hms: string) => Date.parse(`2026-09-13T${hms}Z`);
const pace = (driver: number, time: number) => driverPace(laps, stints, rc, pits, neutral, driver, time);

describe("race pace", () => {
  it("knows when the field was neutralised", () => {
    expect(neutral).toEqual([[at("13:27:18"), at("13:29:32")]]);
  });

  it("marks the laps that don't show pace", () => {
    const result = pace(12, at("15:00:00"));
    const marked = result.laps.filter((lap) => lap.status !== "clean").map((lap) => [lap.lap, lap.status]);
    expect(marked).toEqual([[1, "first"], [14, "in"], [15, "out"]]);
    expect(result.laps.filter((lap) => lap.deleted).map((lap) => lap.lap)).toEqual([6, 23]);
    // #1 stayed out through the VSC on lap 14 and pitted a lap later.
    expect(pace(1, at("15:00:00")).laps.filter((lap) => lap.lap >= 14 && lap.lap <= 16).map((lap) => lap.status)).toEqual(["neutralised", "in", "out"]);
  });

  it("keeps a car's crawl back after stopping out of its pace", () => {
    // #44 stopped on track on lap 5, then got going again and crawled round before retiring.
    const result = pace(44, at("15:00:00"));
    expect(result.laps.filter((lap) => lap.status === "slow").map((lap) => lap.lap)).toEqual([5, 6]);
    expect(result.stints[0].trend).toBeNull();
  });

  it("splits stints as OpenF1 records them", () => {
    const result = pace(63, at("15:00:00"));
    expect(result.stints.map((stint) => [stint.compound, stint.fromLap, stint.toLap])).toEqual([["HARD", 1, 14], ["MEDIUM", 15, 28], ["HARD", 29, 57]]);
    for (const stint of result.stints) {
      const clean = result.laps.filter((lap) => lap.stint === stint.stint && lap.status === "clean").map((lap) => lap.time).sort((first, second) => first - second);
      expect(stint.cleanLaps).toBe(clean.length);
      expect(stint.median).toBeGreaterThanOrEqual(clean[0]);
      expect(stint.median).toBeLessThanOrEqual(clean.at(-1)!);
    }
  });

  it("uses nothing from after the replay time", () => {
    const time = at("13:40:00");
    const result = pace(63, time);
    expect(result.laps.every((lap) => lap.end <= time)).toBe(true);
    // Mid-race the second stint is still running: it ends at the last completed lap, not lap 28.
    const last = result.laps.at(-1)!.lap;
    expect(result.stints.at(-1)).toMatchObject({ compound: "MEDIUM", toLap: last });
    expect(last).toBeLessThan(28);
  });
});
