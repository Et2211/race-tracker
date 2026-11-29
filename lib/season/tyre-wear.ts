import { median } from "./car-pace";
import type { RaceDigest } from "./race-digest";
import type { StrategyDigest } from "./strategy";

/**
 * Tyre wear: how much slower each lap gets as a set ages, measured on clean racing laps.
 *
 * In each stint, the trend of lap time against lap is the median of the slopes between every pair
 * of its clean laps (so a lap or two lost in traffic doesn't tilt it). A stint counts from its
 * second lap on the tyres (the first is the out-lap; the next, often still warming them) and needs
 * at least MIN_STINT_LAPS clean laps. Intermediates and wets are left out: on a drying or wetting
 * track the conditions, not the tyres, set the trend.
 *
 * What a stopwatch sees is the tyres losing time and the car gaining it as fuel burns off (and the
 * track rubbering in). FUEL_EFFECT is the range of that gain a lap, so a stint's tyre wear is its
 * measured trend plus that: a range, not a single figure.
 *
 * Teams are compared with the field on the same compound in the same race: the fuel effect is the
 * same for everyone, so it drops out, and a negative figure means a team's tyres lasted better.
 */
export const MIN_STINT_LAPS = 8;
/** A race's figure for a compound needs this many stints. */
export const MIN_STINTS = 3;
/** Seconds a lap a car gains as its fuel burns off (about 1.2–1.8 kg a lap, around 0.03 s a lap per kg). */
export const FUEL_EFFECT = { low: 0.03, high: 0.06 } as const;

export const WEAR_COMPOUNDS = ["SOFT", "MEDIUM", "HARD"] as const;
export type WearCompound = (typeof WEAR_COMPOUNDS)[number];

export type StintTrend = { number: number; code: string; team: string; colour: string; compound: WearCompound; from: number; to: number; laps: number; slope: number };

/** The median slope between every pair of points: lap time per lap. Null with fewer than two points. */
export function medianSlope(points: { lap: number; time: number }[]): number | null {
  const slopes: number[] = [];
  for (let first = 0; first < points.length; first++) {
    for (let second = first + 1; second < points.length; second++) {
      const run = points[second].lap - points[first].lap;
      if (run !== 0) slopes.push((points[second].time - points[first].time) / run);
    }
  }
  return median(slopes);
}

const isWearCompound = (compound: string | null): compound is WearCompound => (WEAR_COMPOUNDS as readonly string[]).includes(compound ?? "");

/** Each stint's lap time trend in one race, on slicks, with enough clean laps. */
export function stintTrends(race: RaceDigest, strategy: StrategyDigest): StintTrend[] {
  const byNumber = new Map(race.drivers.map((driver) => [driver.number, driver]));
  return strategy.drivers.flatMap((driver) => {
    const timed = byNumber.get(driver.number);
    if (!timed) return [];
    return driver.stints.flatMap((stint) => {
      if (!isWearCompound(stint.compound)) return [];
      const points = Object.entries(timed.clean)
        .map(([lap, clean]) => ({ lap: Number(lap), ...clean }))
        .filter((lap) => lap.lap > stint.from && lap.lap <= stint.to && (lap.compound === null || lap.compound === stint.compound))
        .sort((first, second) => first.lap - second.lap);
      const slope = points.length >= MIN_STINT_LAPS ? medianSlope(points) : null;
      if (slope === null) return [];
      return [{ number: driver.number, code: driver.code, team: driver.team, colour: driver.colour, compound: stint.compound, from: stint.from, to: stint.to, laps: points.length, slope }];
    });
  });
}

/** A compound in a race (or a season): the typical stint's measured trend, seconds a lap, and how many stints it's from. */
export type CompoundTrend = { slope: number; stints: number };

export type RaceWear = { round: number; label: string; compounds: Partial<Record<WearCompound, CompoundTrend>> };
export type TeamWear = { team: string; colour: string; stints: number; /** Median of the team's stints against the field's typical stint, seconds a lap; negative: lasted better. */ vsField: number };
export type TyreWear = {
  races: RaceWear[];
  /** Over the season: the median of the races' figures, and how many races there are. */
  season: Partial<Record<WearCompound, { slope: number; races: number }>>;
  teams: TeamWear[];
};

export type WearInput = { round: number; label: string; race: RaceDigest | null; strategy: StrategyDigest | null };

export function tyreWear(rounds: WearInput[]): TyreWear {
  const races: RaceWear[] = [];
  const teams = new Map<string, { colour: string; differences: number[] }>();
  for (const { round, label, race, strategy } of rounds) {
    if (!race || !strategy) continue;
    const trends = stintTrends(race, strategy);
    const compounds: RaceWear["compounds"] = {};
    for (const compound of WEAR_COMPOUNDS) {
      const mine = trends.filter((trend) => trend.compound === compound);
      const typical = median(mine.map((trend) => trend.slope));
      if (typical === null || mine.length < MIN_STINTS) continue;
      compounds[compound] = { slope: typical, stints: mine.length };
      for (const trend of mine) {
        const team = teams.get(trend.team) ?? { colour: trend.colour, differences: [] };
        teams.set(trend.team, team);
        team.differences.push(trend.slope - typical);
      }
    }
    if (Object.keys(compounds).length) races.push({ round, label, compounds });
  }
  const season: TyreWear["season"] = {};
  for (const compound of WEAR_COMPOUNDS) {
    const values = races.flatMap((race) => (race.compounds[compound] ? [race.compounds[compound].slope] : []));
    const typical = median(values);
    if (typical !== null) season[compound] = { slope: typical, races: values.length };
  }
  return {
    races,
    season,
    teams: [...teams.entries()]
      .map(([team, { colour, differences }]) => ({ team, colour, stints: differences.length, vsField: median(differences)! }))
      .sort((first, second) => first.vsField - second.vsField || first.team.localeCompare(second.team)),
  };
}
