import type { PassCounts, RaceDigest } from "./race-digest";

/**
 * Racecraft through a season, per driver: places gained or lost on the opening lap, and the
 * places they gained and lost in each race, split by why: on track, around pit stops (strategy,
 * not racing), or from cars retiring. Races a driver didn't start aren't counted for them.
 */
export type RacecraftRound = { round: number; label: string; grid: number | null; lapOne: number | null; made: PassCounts; lost: PassCounts };

export type DriverRacecraft = {
  number: number;
  code: string;
  /** The team and colour of their latest race. */
  team: string;
  colour: string;
  races: number;
  /** Places gained on lap 1 (grid slot minus place after lap 1), summed over the races with both known. */
  lapOne: { races: number; gained: number };
  made: PassCounts;
  lost: PassCounts;
  rounds: RacecraftRound[];
};

export type Racecraft = { drivers: DriverRacecraft[] };

export type RacecraftInput = { round: number; label: string; race: RaceDigest | null };

const zero = (): PassCounts => ({ track: 0, pit: 0, retirement: 0 });
const add = (total: PassCounts, more: PassCounts) => {
  total.track += more.track;
  total.pit += more.pit;
  total.retirement += more.retirement;
};

/** Net places from passes on track: made minus lost. */
export const netTrack = (driver: Pick<DriverRacecraft, "made" | "lost">) => driver.made.track - driver.lost.track;

export function racecraft(rounds: RacecraftInput[]): Racecraft {
  const byDriver = new Map<number, DriverRacecraft>();
  for (const { round, label, race } of rounds) {
    if (!race) continue;
    for (const entry of race.drivers) {
      if (entry.status === "did not start") continue;
      let driver = byDriver.get(entry.number);
      if (!driver) {
        driver = { number: entry.number, code: entry.code, team: entry.team, colour: entry.colour, races: 0, lapOne: { races: 0, gained: 0 }, made: zero(), lost: zero(), rounds: [] };
        byDriver.set(entry.number, driver);
      }
      driver.code = entry.code;
      driver.team = entry.team;
      driver.colour = entry.colour;
      driver.races++;
      if (entry.grid !== null && entry.lapOne !== null) {
        driver.lapOne.races++;
        driver.lapOne.gained += entry.grid - entry.lapOne;
      }
      add(driver.made, entry.passes.made);
      add(driver.lost, entry.passes.lost);
      driver.rounds.push({ round, label, grid: entry.grid, lapOne: entry.lapOne, made: entry.passes.made, lost: entry.passes.lost });
    }
  }
  // Most net places on track first, then most gained on lap 1.
  const drivers = [...byDriver.values()].sort((first, second) => netTrack(second) - netTrack(first) || second.lapOne.gained - first.lapOne.gained || first.code.localeCompare(second.code));
  return { drivers };
}
