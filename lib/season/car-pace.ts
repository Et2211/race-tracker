import type { Driver, SessionResult } from "@/lib/openf1/types";
import { placeOf } from "@/lib/openf1/place";

/**
 * Car pace through a season: in each round's qualifying, how far each team's fastest lap was
 * behind the fastest car, as a percentage. The usual one-lap measure of who has the quickest car
 * and how that changes with upgrades. Times are the official ones in OpenF1's classification (the
 * best of Q1, Q2 and Q3 for each driver; deleted laps are already out of them).
 *
 * Its limits, shown with the chart: a team knocked out early set its time on a slower track than
 * the Q3 runners, a wet session or a red flag mixes things up, and a car with no time (crashed,
 * didn't run, disqualified) leaves a gap rather than a guess.
 */

/** One qualifying session, reduced to what the season needs. Stored per session, so a season is rebuilt without reading every session again. */
export type QualifyingDigest = {
  version: 3;
  sessionKey: number;
  meetingKey: number;
  /** When qualifying started, ISO. */
  date: string;
  drivers: {
    number: number;
    code: string;
    team: string;
    colour: string;
    /** Best of Q1, Q2 and Q3, seconds; null without a counting time. */
    best: number | null;
    /** Classified position; null when removed from the result. */
    position: number | null;
    /** Q1, Q2 and Q3 times, seconds; null where the driver set none (or was knocked out before it). */
    phases: [number | null, number | null, number | null];
  }[];
};

/** A driver's Q1, Q2 and Q3 times from a classification row (a single time counts as Q1). */
export function phaseTimes(duration: number | (number | null)[] | null): [number | null, number | null, number | null] {
  const times = Array.isArray(duration) ? duration : [duration];
  const valid = (time: number | null | undefined) => (typeof time === "number" && time > 0 ? time : null);
  return [valid(times[0]), valid(times[1]), valid(times[2])];
}

/**
 * A driver's best time in a classification: the fastest of their Q1/Q2/Q3 times. Null without
 * one, and for a driver removed from the result: disqualified, or left unclassified though times
 * are listed (OpenF1 doesn't always set `dsq`; the 2026 Miami and Mexico City exclusions have
 * times but no position, and start from the back).
 */
export function bestTime(result: { duration: number | (number | null)[] | null; dsq: boolean; position: SessionResult["position"] }): number | null {
  if (result.dsq || result.position === null) return null;
  const times = (Array.isArray(result.duration) ? result.duration : [result.duration]).filter((time): time is number => typeof time === "number" && time > 0);
  return times.length ? Math.min(...times) : null;
}

export function qualifyingDigest(session: { session_key: number; meeting_key: number; date_start: string }, drivers: Driver[], results: SessionResult[]): QualifyingDigest {
  const byNumber = new Map(drivers.map((driver) => [driver.driver_number, driver]));
  return {
    version: 3,
    sessionKey: session.session_key,
    meetingKey: session.meeting_key,
    date: session.date_start,
    drivers: results
      .filter((result) => byNumber.get(result.driver_number)?.team_name)
      .map((result) => {
        const driver = byNumber.get(result.driver_number)!;
        const removed = result.dsq || result.position === null;
        return {
          number: result.driver_number,
          code: driver.name_acronym,
          team: driver.team_name!,
          colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
          best: bestTime(result),
          // A status code in place of a place ("RT": no counting lap) is no place; any times still count.
          position: removed ? null : placeOf(result.position),
          phases: removed ? [null, null, null] : phaseTimes(result.duration),
        };
      }),
  };
}

export type PaceRound = { round: number; label: string; sessionKey: number | null; fastest: number | null };
export type TeamPace = {
  team: string;
  colour: string;
  /** Per round, % behind the fastest car (0 = fastest); null where the team set no time or the round has no data. */
  gaps: (number | null)[];
  /** The team's best time per round, seconds. */
  times: (number | null)[];
  /**
   * The median of the rounds with a gap: the team's typical deficit. A median, not a mean, so one
   * wet or red-flagged session (2023's Zandvoort put most of the field 13% back) doesn't skew it.
   */
  median: number | null;
  /** Rounds where this team was the fastest. */
  fastest: number;
};
export type CarPace = {
  rounds: PaceRound[];
  teams: TeamPace[];
  /** The charts' shared scale, % behind: about the 95th percentile, so a wet round doesn't squash every line; points beyond it are marked. */
  ceiling: number;
};

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((first, second) => first - second);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The 95th percentile rounded up to half a percent, at least 1.5 %. */
export function ceilingOf(gaps: number[]): number {
  if (!gaps.length) return 1.5;
  const sorted = [...gaps].sort((first, second) => first - second);
  return Math.max(1.5, Math.ceil(sorted[Math.floor(0.95 * (sorted.length - 1))] * 2) / 2);
}

/**
 * The season from its rounds in order; a round without stored qualifying is kept (and drawn as a
 * gap) so the rounds line up with the calendar. Teams are listed by median gap, fastest first;
 * each keeps the colour of its latest appearance.
 */
export function carPace(rounds: { round: number; label: string; digest: QualifyingDigest | null }[]): CarPace {
  const teams = new Map<string, TeamPace>();
  const out: PaceRound[] = [];
  rounds.forEach(({ round, label, digest }, index) => {
    const best = new Map<string, number>();
    for (const driver of digest?.drivers ?? []) {
      if (driver.best === null) continue;
      best.set(driver.team, Math.min(best.get(driver.team) ?? Infinity, driver.best));
    }
    const fastest = best.size ? Math.min(...best.values()) : null;
    out.push({ round, label, sessionKey: digest?.sessionKey ?? null, fastest });
    for (const driver of digest?.drivers ?? []) {
      let teamPace = teams.get(driver.team);
      if (!teamPace) teams.set(driver.team, (teamPace = { team: driver.team, colour: driver.colour, gaps: Array(rounds.length).fill(null), times: Array(rounds.length).fill(null), median: null, fastest: 0 }));
      teamPace.colour = driver.colour;
      const time = best.get(driver.team) ?? null;
      teamPace.times[index] = time;
      teamPace.gaps[index] = time !== null && fastest !== null ? ((time - fastest) / fastest) * 100 : null;
    }
  });
  for (const teamPace of teams.values()) {
    teamPace.median = median(teamPace.gaps.filter((gap): gap is number => gap !== null));
    teamPace.fastest = teamPace.gaps.filter((gap) => gap === 0).length;
  }
  const all = [...teams.values()].flatMap((teamPace) => teamPace.gaps.filter((gap): gap is number => gap !== null));
  return { rounds: out, teams: [...teams.values()].sort((first, second) => (first.median ?? Infinity) - (second.median ?? Infinity)), ceiling: ceilingOf(all) };
}

/** Gridlines at round steps (0.25, 0.5 or 1 %), at most about `most` of them, down to the ceiling. */
export function roundTicks(ceiling: number, most: number): number[] {
  const step = [0.25, 0.5, 1, 2].find((step) => ceiling / step <= most + 1) ?? 2;
  const out: number[] = [];
  for (let index = 0; index <= ceiling + 1e-9; index += step) out.push(Number(index.toFixed(2)));
  return out;
}

/** A gap as a %: two decimals under 1 %, one above. */
export const gapPct = (gap: number) => `${gap < 0.995 ? gap.toFixed(2) : gap.toFixed(1)}%`;

/** A lap time, m:ss.sss. */
export const lapTime = (seconds: number) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(3).padStart(6, "0")}`;

/** A team's season in words: "typically fastest", "typically 0.26% back", "no times". */
export const typicalGap = (team: Pick<TeamPace, "median">) => (team.median === null ? "no times" : team.median === 0 ? "typically fastest" : `typically ${gapPct(team.median)} back`);

/** Line segments through the values that exist, as SVG points; a missing value breaks the line. */
export function lineSegments(values: (number | null)[], xForIndex: (i: number) => number, yForValue: (v: number) => number): string[] {
  const out: string[] = [];
  let run: string[] = [];
  values.forEach((value, index) => {
    if (value === null) {
      if (run.length) out.push(run.join(" "));
      run = [];
    } else run.push(`${xForIndex(index).toFixed(1)},${yForValue(value).toFixed(1)}`);
  });
  if (run.length) out.push(run.join(" "));
  return out;
}

/** A team in one round: the gap to the fastest car and its time, each null when it set none. */
export type PacePoint = { round: PaceRound; gap: number | null; time: number | null };
