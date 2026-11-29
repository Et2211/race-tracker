import type { Stint } from "@/lib/openf1/types";
import type { StrategyDigest } from "@/lib/season/strategy";

/** The tyres a car is on: compound, and its age: which lap of the set's life the car is on (1 on a new set's first lap); null when not known. */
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
      tyres.set(driver.number, { compound: last.compound, age: last.ageAtStart === null || driver.laps === null ? null : last.ageAtStart + (driver.laps - last.from) + 1 });
    } else if (beforeStart) {
      const first = stints.find((stint) => stint.driver_number === driver.number && stint.stint_number === 1);
      // On the grid: the lap the set is about to start.
      if (first) tyres.set(driver.number, { compound: first.compound, age: first.tyre_age_at_start === null ? null : first.tyre_age_at_start + 1 });
    }
  }
  return tyres;
}
