import type { QualifyingDigest } from "./car-pace";
import type { PassCounts, RaceDigest } from "./race-digest";
import type { StewardsDigest } from "./stewards";

/** One driver's weekend: qualifying, the race, and the stewards. Null where a session isn't stored or they weren't in it. */
export type DriverRound = {
  round: number;
  label: string;
  team: string | null;
  qualifying: number | null;
  grid: number | null;
  /** Classified position; null when not finished (see `status`). */
  finish: number | null;
  status: RaceDigest["drivers"][number]["status"] | null;
  /** Places gained on lap 1 (grid slot minus place after lap 1). */
  lapOne: number | null;
  passes: { made: PassCounts; lost: PassCounts } | null;
  penalties: string[];
  deletedLaps: number;
};

export type DriverSeason = {
  number: number;
  code: string;
  /** Full name where a race is stored ("Lando Norris"), else the code. */
  name: string;
  /** The team of their latest session, and every team they drove for. */
  team: string;
  colour: string;
  teams: string[];
  rounds: DriverRound[];
};

export type DriverSeasonInput = {
  round: number;
  label: string;
  qualifying: QualifyingDigest | null;
  race: RaceDigest | null;
  qualifyingStewards: StewardsDigest | null;
  raceStewards: StewardsDigest | null;
};

/** Every driver's season, round by round, in car number order. */
export function driverSeasons(rounds: DriverSeasonInput[]): DriverSeason[] {
  const seasons = new Map<number, DriverSeason>();
  const seasonFor = (entry: { number: number; code: string; team: string; colour: string }) => {
    let season = seasons.get(entry.number);
    if (!season) {
      season = { number: entry.number, code: entry.code, name: entry.code, team: entry.team, colour: entry.colour, teams: [], rounds: [] };
      seasons.set(entry.number, season);
    }
    Object.assign(season, { code: entry.code, team: entry.team, colour: entry.colour });
    if (!season.teams.includes(entry.team)) season.teams.push(entry.team);
    return season;
  };
  for (const { round, label, qualifying, race, qualifyingStewards, raceStewards } of rounds) {
    const numbers = new Set([...(qualifying?.drivers ?? []), ...(race?.drivers ?? [])].map((driver) => driver.number));
    for (const number of numbers) {
      const inQualifying = qualifying?.drivers.find((driver) => driver.number === number) ?? null;
      const inRace = race?.drivers.find((driver) => driver.number === number) ?? null;
      const season = seasonFor((inRace ?? inQualifying)!);
      if (inRace?.name) season.name = inRace.name;
      const stewards = [qualifyingStewards, raceStewards].map((digest) => digest?.drivers.find((driver) => driver.number === number) ?? null);
      season.rounds.push({
        round,
        label,
        team: (inRace ?? inQualifying)!.team,
        qualifying: inQualifying?.position ?? null,
        grid: inRace?.grid ?? null,
        finish: inRace && inRace.status === "finished" ? inRace.position : null,
        status: inRace?.status ?? null,
        lapOne: inRace && inRace.grid !== null && inRace.lapOne !== null ? inRace.grid - inRace.lapOne : null,
        passes: inRace ? inRace.passes : null,
        penalties: stewards.flatMap((entry) => entry?.penalties ?? []),
        deletedLaps: stewards.reduce((sum, entry) => sum + (entry?.deletedLaps ?? 0), 0),
      });
    }
  }
  return [...seasons.values()].sort((first, second) => first.number - second.number);
}
