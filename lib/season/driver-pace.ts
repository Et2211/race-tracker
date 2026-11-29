import { ceilingOf, median, type QualifyingDigest } from "./car-pace";

/**
 * Driver pace through a season: in each round's qualifying, how far each driver's best lap was
 * behind the fastest car, as a percentage, the same measure as car pace but per driver. Within a
 * team it separates the drivers; across teams it mostly shows the car.
 *
 * A driver ranks once they have `MIN_RANKED_ROUNDS` qualifying times: a substitute's one good
 * session is not a season.
 */
export const MIN_RANKED_ROUNDS = 3;

export type DriverPace = {
  number: number;
  code: string;
  /** The team of their latest qualifying, and its colour. */
  team: string;
  colour: string;
  /** Per round, % behind the fastest car (0 = fastest); null without a time. */
  gaps: (number | null)[];
  /** Their best time per round, seconds. */
  times: (number | null)[];
  /** The median of the rounds with a time. */
  median: number | null;
  /** Rounds where they were the fastest. */
  fastest: number;
  /** Rounds with a time. */
  rounds: number;
};

export type DriverPaceSeason = {
  /** Ranked drivers by median gap, fastest first; then those with too few rounds, most rounds first. */
  drivers: DriverPace[];
  /** The charts' shared scale, % behind (as car pace's, from the drivers' gaps). */
  ceiling: number;
};

export function driverPace(rounds: { digest: QualifyingDigest | null }[]): DriverPaceSeason {
  const drivers = new Map<number, DriverPace>();
  rounds.forEach(({ digest }, index) => {
    const times = (digest?.drivers ?? []).flatMap((driver) => (driver.best === null ? [] : [driver.best]));
    const fastest = times.length ? Math.min(...times) : null;
    for (const driver of digest?.drivers ?? []) {
      let entry = drivers.get(driver.number);
      if (!entry) drivers.set(driver.number, (entry = { number: driver.number, code: driver.code, team: driver.team, colour: driver.colour, gaps: Array(rounds.length).fill(null), times: Array(rounds.length).fill(null), median: null, fastest: 0, rounds: 0 }));
      Object.assign(entry, { code: driver.code, team: driver.team, colour: driver.colour });
      entry.times[index] = driver.best;
      entry.gaps[index] = driver.best !== null && fastest !== null ? ((driver.best - fastest) / fastest) * 100 : null;
    }
  });
  for (const entry of drivers.values()) {
    const gaps = entry.gaps.filter((gap): gap is number => gap !== null);
    entry.median = median(gaps);
    entry.fastest = gaps.filter((gap) => gap === 0).length;
    entry.rounds = gaps.length;
  }
  const ranked = (entry: DriverPace) => entry.rounds >= MIN_RANKED_ROUNDS;
  const all = [...drivers.values()];
  return {
    drivers: [
      ...all.filter(ranked).sort((first, second) => first.median! - second.median!),
      ...all.filter((entry) => !ranked(entry)).sort((first, second) => second.rounds - first.rounds || (first.median ?? Infinity) - (second.median ?? Infinity)),
    ],
    ceiling: ceilingOf(all.flatMap((entry) => entry.gaps.filter((gap): gap is number => gap !== null))),
  };
}
