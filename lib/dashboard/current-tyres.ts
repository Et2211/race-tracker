import type { Stint } from "@/lib/openf1/types";
import type { StrategyDigest } from "@/lib/season/strategy";

/** The tyres a car is on: compound, and laps the set has done (counting laps before this stint); null when not known. */
export type CurrentTyre = { compound: string | null; age: number | null };

/**
 * Each car's tyres at the moment the strategy was taken (`strategyAt`): its last stint so far, aged
 * by the laps since. Before lights out, the tyres each car starts on. A car with no stints yet has
 * none.
 */
export function currentTyres(strategy: StrategyDigest, stints: Stint[], beforeStart: boolean): Map<number, CurrentTyre> {
  const tyres = new Map<number, CurrentTyre>();
  for (const driver of strategy.drivers) {
    const last = driver.stints.at(-1);
    if (last) {
      tyres.set(driver.number, { compound: last.compound, age: last.ageAtStart === null || driver.laps === null ? null : last.ageAtStart + (driver.laps - last.from) });
    } else if (beforeStart) {
      const first = stints.find((stint) => stint.driver_number === driver.number && stint.stint_number === 1);
      if (first) tyres.set(driver.number, { compound: first.compound, age: first.tyre_age_at_start });
    }
  }
  return tyres;
}
