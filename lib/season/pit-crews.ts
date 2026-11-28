import type { Driver, PitRow } from "@/lib/openf1/types";
import { median } from "./car-pace";

/**
 * Pit crews through a season, per team: how many stops, and how long they took, both in the pit
 * lane (entry to exit, which includes the limiter run and depends on the circuit) and stationary
 * (the crew's part: wheels off to wheels on, which OpenF1 gives to a tenth of a second, and not
 * for every stop). Typical times are medians, so a stop with a penalty served, a repair or a red
 * flag in the lane doesn't move them; best times are the quickest stop.
 */
export type PitStopEntry = { driver: number; code: string; team: string; colour: string; lap: number; lane: number | null; stationary: number | null };

export type PitDigest = { version: 1; sessionKey: number; stops: PitStopEntry[] };

export function pitDigest(session: { session_key: number }, drivers: Driver[], pits: PitRow[]): PitDigest {
  const byNumber = new Map(drivers.map((driver) => [driver.driver_number, driver]));
  return {
    version: 1,
    sessionKey: session.session_key,
    stops: pits
      .filter((pit) => byNumber.get(pit.driver_number)?.team_name)
      .map((pit) => {
        const driver = byNumber.get(pit.driver_number)!;
        const valid = (seconds: number | null | undefined) => (typeof seconds === "number" && seconds > 0 ? seconds : null);
        return {
          driver: pit.driver_number,
          code: driver.name_acronym,
          team: driver.team_name!,
          colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
          lap: pit.lap_number,
          lane: valid(pit.lane_duration),
          stationary: valid(pit.stop_duration),
        };
      }),
  };
}

export type BestStop = { seconds: number; code: string; round: number; label: string };
export type Timing = { count: number; median: number | null; best: BestStop | null };

export type TeamPitCrew = { team: string; colour: string; stops: number; lane: Timing; stationary: Timing };
export type PitCrews = { teams: TeamPitCrew[] };

export type PitCrewsInput = { round: number; label: string; pits: PitDigest | null };

export function pitCrews(rounds: PitCrewsInput[]): PitCrews {
  type Tally = { team: string; colour: string; stops: number; lane: { seconds: number; code: string; round: number; label: string }[]; stationary: { seconds: number; code: string; round: number; label: string }[] };
  const tallies = new Map<string, Tally>();
  for (const { round, label, pits } of rounds) {
    for (const stop of pits?.stops ?? []) {
      const tally = tallies.get(stop.team) ?? { team: stop.team, colour: stop.colour, stops: 0, lane: [], stationary: [] };
      tally.colour = stop.colour;
      tally.stops++;
      if (stop.lane !== null) tally.lane.push({ seconds: stop.lane, code: stop.code, round, label });
      if (stop.stationary !== null) tally.stationary.push({ seconds: stop.stationary, code: stop.code, round, label });
      tallies.set(stop.team, tally);
    }
  }
  const timing = (stops: Tally["lane"]): Timing => {
    const best = stops.reduce<Tally["lane"][number] | null>((quickest, stop) => (!quickest || stop.seconds < quickest.seconds ? stop : quickest), null);
    return { count: stops.length, median: median(stops.map((stop) => stop.seconds)), best };
  };
  const teams = [...tallies.values()].map((tally) => ({ team: tally.team, colour: tally.colour, stops: tally.stops, lane: timing(tally.lane), stationary: timing(tally.stationary) }));
  // Quickest typical stationary time first; teams without one after, by pit lane time.
  const rank = (value: number | null) => value ?? Infinity;
  teams.sort((first, second) => rank(first.stationary.median) - rank(second.stationary.median) || rank(first.lane.median) - rank(second.lane.median) || first.team.localeCompare(second.team));
  return { teams };
}
