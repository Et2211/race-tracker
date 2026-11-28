import type { QualifyingDigest } from "./car-pace";
import type { RaceDigest } from "./race-digest";

/**
 * Qualifying against the race, per driver: where they typically qualified, started (grid
 * penalties included: the grid slot is the position feed at lights out) and finished, and how
 * many places they typically made up from the grid. Averages leave out what isn't there: a
 * qualifying with no classified position, a race not finished (counted as a retirement instead,
 * so a breakdown doesn't drag the average finish down), a race not started.
 */
export type Average = { count: number; average: number | null };

export type DriverQualifyingRace = {
  number: number;
  code: string;
  /** The team and colour of their latest session. */
  team: string;
  colour: string;
  qualifying: Average;
  grid: Average;
  finish: Average;
  /** Places made up from the grid to the flag, in races with both. */
  gained: Average;
  retirements: number;
};

export type QualifyingRace = { drivers: DriverQualifyingRace[] };

export type QualifyingRaceInput = { qualifying: QualifyingDigest | null; race: RaceDigest | null };

const averageOf = (values: number[]): Average => ({ count: values.length, average: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null });

export function qualifyingRace(rounds: QualifyingRaceInput[]): QualifyingRace {
  type Tally = { number: number; code: string; team: string; colour: string; qualifying: number[]; grid: number[]; finish: number[]; gained: number[]; retirements: number };
  const tallies = new Map<number, Tally>();
  const tallyFor = (entry: { number: number; code: string; team: string; colour: string }) => {
    const tally = tallies.get(entry.number) ?? { number: entry.number, code: entry.code, team: entry.team, colour: entry.colour, qualifying: [], grid: [], finish: [], gained: [], retirements: 0 };
    Object.assign(tally, { code: entry.code, team: entry.team, colour: entry.colour });
    tallies.set(entry.number, tally);
    return tally;
  };
  for (const { qualifying, race } of rounds) {
    for (const entry of qualifying?.drivers ?? []) {
      const tally = tallyFor(entry);
      if (entry.position !== null) tally.qualifying.push(entry.position);
    }
    for (const entry of race?.drivers ?? []) {
      if (entry.status === "did not start") continue;
      const tally = tallyFor(entry);
      if (entry.grid !== null) tally.grid.push(entry.grid);
      if (entry.status === "finished" && entry.position !== null) {
        tally.finish.push(entry.position);
        if (entry.grid !== null) tally.gained.push(entry.grid - entry.position);
      } else {
        tally.retirements++;
      }
    }
  }
  const drivers = [...tallies.values()].map((tally) => ({
    number: tally.number,
    code: tally.code,
    team: tally.team,
    colour: tally.colour,
    qualifying: averageOf(tally.qualifying),
    grid: averageOf(tally.grid),
    finish: averageOf(tally.finish),
    gained: averageOf(tally.gained),
    retirements: tally.retirements,
  }));
  // Best average finish first; drivers with no finish after, by qualifying.
  const rank = (value: number | null) => value ?? Infinity;
  drivers.sort((first, second) => rank(first.finish.average) - rank(second.finish.average) || rank(first.qualifying.average) - rank(second.qualifying.average) || first.code.localeCompare(second.code));
  return { drivers };
}
