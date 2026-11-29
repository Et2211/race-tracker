import { describe, expect, it } from "vitest";
import type { Stint } from "@/lib/openf1/types";
import type { StrategyDigest, StrategyDriver } from "@/lib/season/strategy";
import { currentTyres } from "./current-tyres";

const driver = (number: number, laps: number, stints: StrategyDriver["stints"]): StrategyDriver => ({ number, code: `D${number}`, team: "Team", colour: "#fff", finish: null, status: "finished", laps, stints });
const strategy = (drivers: StrategyDriver[]): StrategyDigest => ({ version: 5, sessionKey: 1, laps: 57, drivers });

describe("each car's tyres at a moment", () => {
  it("counts a new set's first lap as 1", () => {
    const tyres = currentTyres(strategy([driver(1, 16, [{ compound: "MEDIUM", from: 1, to: 15, ageAtStart: 0, redFlag: false }, { compound: "HARD", from: 16, to: 16, ageAtStart: 0, redFlag: false }])]), [], false);
    expect(tyres.get(1)).toEqual({ compound: "HARD", age: 1 });
  });

  it("takes the last stint so far, aged by the laps since it began", () => {
    const tyres = currentTyres(
      strategy([
        driver(1, 20, [{ compound: "MEDIUM", from: 1, to: 15, ageAtStart: 0, redFlag: false }, { compound: "HARD", from: 16, to: 20, ageAtStart: 0, redFlag: false }]),
        driver(12, 20, [{ compound: "SOFT", from: 1, to: 20, ageAtStart: 3, redFlag: false }]),
        driver(44, 20, [{ compound: null, from: 1, to: 20, ageAtStart: null, redFlag: false }]),
      ]),
      [],
      false,
    );
    // On lap 20: the 5th lap of the hards fitted for lap 16; the softs, used for 3 laps before, on their 23rd.
    expect(tyres.get(1)).toEqual({ compound: "HARD", age: 5 });
    expect(tyres.get(12)).toEqual({ compound: "SOFT", age: 23 });
    expect(tyres.get(44)).toEqual({ compound: null, age: null });
  });

  it("before lights out, the tyres each car starts on; otherwise none without a stint", () => {
    const stints: Stint[] = [{ driver_number: 1, stint_number: 1, lap_start: 1, lap_end: 15, compound: "MEDIUM", tyre_age_at_start: 0 }];
    expect(currentTyres(strategy([driver(1, 0, [])]), stints, true).get(1)).toEqual({ compound: "MEDIUM", age: 1 });
    expect(currentTyres(strategy([driver(1, 0, [])]), stints, false).has(1)).toBe(false);
  });
});
