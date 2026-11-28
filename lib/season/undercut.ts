import type { Driver, Lap, PitRow, RaceControl } from "@/lib/openf1/types";
import { neutralisedPeriods } from "@/lib/driver/pace";
import { median } from "./car-pace";

/**
 * Undercuts and overcuts: two cars close on track, one stops, the other stops a few laps later;
 * who is ahead once both are back up to speed?
 *
 * The gap is measured where both cars cross the line: at the end of the lap before the first car
 * comes in, and at the end of the second car's out-lap (a pit row's lap is the in-lap). A pair
 * counts when they were within CLOSE_GAP seconds before, the second stop came 1–MAX_RESPONSE laps
 * after the first, neither stopped again in between, and no safety car, VSC or red flag came in
 * that window (a stop under one is a different, cheaper thing).
 *
 * The car that stopped first was trying the undercut if it was behind, and the one that stayed out
 * the overcut if it was behind; it worked if that car came out ahead. `gained` is the time the
 * first car to stop gained on the other, seconds.
 */
export const CLOSE_GAP = 3;
export const MAX_RESPONSE = 6;

export type BattleCar = { number: number; code: string; team: string; colour: string; lap: number };
export type PitBattle = {
  /** The car that stopped first, and the one that stopped after. */
  first: BattleCar;
  second: BattleCar;
  /** The first car's gap behind the second, seconds (negative: ahead): before the stops, and after. */
  before: number;
  after: number;
  kind: "undercut" | "overcut";
  worked: boolean;
  gained: number;
};

export type UndercutDigest = { version: 1; sessionKey: number; battles: PitBattle[] };

/** When each driver crossed the line at the end of each lap, ms. */
function lineCrossings(laps: Lap[]): Map<number, Map<number, number>> {
  const crossings = new Map<number, Map<number, number>>();
  for (const lap of laps) {
    if (!lap.date_start || lap.lap_duration === null) continue;
    const mine = crossings.get(lap.driver_number) ?? new Map<number, number>();
    crossings.set(lap.driver_number, mine);
    mine.set(lap.lap_number, Date.parse(lap.date_start) + lap.lap_duration * 1000);
  }
  return crossings;
}

export function undercutDigest(session: { session_key: number }, drivers: Driver[], laps: Lap[], pits: PitRow[], raceControl: RaceControl[]): UndercutDigest {
  const byNumber = new Map(drivers.map((driver) => [driver.driver_number, driver]));
  const crossings = lineCrossings(laps);
  const neutralised = neutralisedPeriods(raceControl);
  const stopsOf = new Map<number, number[]>();
  for (const pit of pits) stopsOf.set(pit.driver_number, [...(stopsOf.get(pit.driver_number) ?? []), pit.lap_number]);
  for (const stops of stopsOf.values()) stops.sort((first, second) => first - second);
  const car = (number: number, lap: number): BattleCar | null => {
    const driver = byNumber.get(number);
    return driver?.team_name ? { number, code: driver.name_acronym, team: driver.team_name, colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2", lap } : null;
  };
  const battles: PitBattle[] = [];
  for (const [firstNumber, firstStops] of stopsOf) {
    for (const firstLap of firstStops) {
      for (const [secondNumber, secondStops] of stopsOf) {
        if (secondNumber === firstNumber) continue;
        const secondLap = secondStops.find((lap) => lap > firstLap && lap - firstLap <= MAX_RESPONSE);
        if (secondLap === undefined) continue;
        // Neither stopped again in between, and the second hadn't just stopped either.
        if (firstStops.some((lap) => lap > firstLap && lap <= secondLap + 1)) continue;
        if (secondStops.some((lap) => lap >= firstLap - 1 && lap < secondLap)) continue;
        const firstCrossings = crossings.get(firstNumber);
        const secondCrossings = crossings.get(secondNumber);
        const firstBefore = firstCrossings?.get(firstLap - 1);
        const secondBefore = secondCrossings?.get(firstLap - 1);
        const firstAfter = firstCrossings?.get(secondLap + 1);
        const secondAfter = secondCrossings?.get(secondLap + 1);
        if (firstBefore === undefined || secondBefore === undefined || firstAfter === undefined || secondAfter === undefined) continue;
        const before = (firstBefore - secondBefore) / 1000;
        if (Math.abs(before) > CLOSE_GAP) continue;
        const windowStart = Math.min(firstBefore, secondBefore);
        const windowEnd = Math.max(firstAfter, secondAfter);
        if (neutralised.some(([start, end]) => start <= windowEnd && end >= windowStart)) continue;
        const first = car(firstNumber, firstLap);
        const second = car(secondNumber, secondLap);
        if (!first || !second) continue;
        const after = (firstAfter - secondAfter) / 1000;
        const kind = before > 0 ? "undercut" : "overcut";
        battles.push({ first, second, before, after, kind, worked: kind === "undercut" ? after < 0 : after > 0, gained: before - after });
      }
    }
  }
  battles.sort((first, second) => first.first.lap - second.first.lap || first.first.code.localeCompare(second.first.code));
  return { version: 1, sessionKey: session.session_key, battles };
}

export type Tally = { tried: number; worked: number };
export type RaceUndercuts = { round: number; label: string; undercut: Tally; overcut: Tally; /** Typical time the first car to stop gained, seconds. */ gained: number | null; battles: PitBattle[] };
export type TeamUndercuts = { team: string; colour: string; undercut: Tally; overcut: Tally };
export type SeasonUndercuts = { races: RaceUndercuts[]; undercut: Tally; overcut: Tally; gained: number | null; teams: TeamUndercuts[] };

const tally = (battles: PitBattle[], kind: PitBattle["kind"]): Tally => {
  const mine = battles.filter((battle) => battle.kind === kind);
  return { tried: mine.length, worked: mine.filter((battle) => battle.worked).length };
};

export function seasonUndercuts(rounds: { round: number; label: string; undercuts: UndercutDigest | null }[]): SeasonUndercuts {
  const races = rounds.flatMap(({ round, label, undercuts }) =>
    undercuts ? [{ round, label, undercut: tally(undercuts.battles, "undercut"), overcut: tally(undercuts.battles, "overcut"), gained: median(undercuts.battles.map((battle) => battle.gained)), battles: undercuts.battles }] : [],
  );
  const all = races.flatMap((race) => race.battles);
  const teams = new Map<string, TeamUndercuts>();
  const teamOf = (battleCar: BattleCar) => {
    const team = teams.get(battleCar.team) ?? { team: battleCar.team, colour: battleCar.colour, undercut: { tried: 0, worked: 0 }, overcut: { tried: 0, worked: 0 } };
    teams.set(battleCar.team, team);
    return team;
  };
  for (const battle of all) {
    // Credited to the car that tried it: the one behind.
    const trier = battle.kind === "undercut" ? battle.first : battle.second;
    const counts = teamOf(trier)[battle.kind];
    counts.tried += 1;
    if (battle.worked) counts.worked += 1;
  }
  const rate = (team: TeamUndercuts) => (team.undercut.tried + team.overcut.tried ? (team.undercut.worked + team.overcut.worked) / (team.undercut.tried + team.overcut.tried) : 0);
  return {
    races,
    undercut: tally(all, "undercut"),
    overcut: tally(all, "overcut"),
    gained: median(all.map((battle) => battle.gained)),
    teams: [...teams.values()].sort((first, second) => rate(second) - rate(first) || second.undercut.tried + second.overcut.tried - (first.undercut.tried + first.overcut.tried) || first.team.localeCompare(second.team)),
  };
}
