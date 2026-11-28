import type { Driver, SessionResult } from "@/lib/openf1/types";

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
  version: 1;
  sessionKey: number;
  meetingKey: number;
  /** When qualifying started, ISO. */
  date: string;
  drivers: { number: number; code: string; team: string; colour: string; best: number | null }[];
};

/**
 * A driver's best time in a classification: the fastest of their Q1/Q2/Q3 times. Null without
 * one, and for a driver removed from the result: disqualified, or left unclassified though times
 * are listed (OpenF1 doesn't always set `dsq`; the 2026 Miami and Mexico City exclusions have
 * times but no position, and start from the back).
 */
export function bestTime(r: { duration: number | (number | null)[] | null; dsq: boolean; position: number | null }): number | null {
  if (r.dsq || r.position === null) return null;
  const times = (Array.isArray(r.duration) ? r.duration : [r.duration]).filter((t): t is number => typeof t === "number" && t > 0);
  return times.length ? Math.min(...times) : null;
}

export function qualifyingDigest(session: { session_key: number; meeting_key: number; date_start: string }, drivers: Driver[], results: SessionResult[]): QualifyingDigest {
  const byNumber = new Map(drivers.map((d) => [d.driver_number, d]));
  return {
    version: 1,
    sessionKey: session.session_key,
    meetingKey: session.meeting_key,
    date: session.date_start,
    drivers: results
      .filter((r) => byNumber.get(r.driver_number)?.team_name)
      .map((r) => {
        const d = byNumber.get(r.driver_number)!;
        return { number: r.driver_number, code: d.name_acronym, team: d.team_name!, colour: d.team_colour ? `#${d.team_colour}` : "#9AA3B2", best: bestTime(r) };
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
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** The 95th percentile rounded up to half a percent, at least 1.5 %. */
export function ceilingOf(gaps: number[]): number {
  if (!gaps.length) return 1.5;
  const s = [...gaps].sort((a, b) => a - b);
  return Math.max(1.5, Math.ceil(s[Math.floor(0.95 * (s.length - 1))] * 2) / 2);
}

/**
 * The season from its rounds in order; a round without stored qualifying is kept (and drawn as a
 * gap) so the rounds line up with the calendar. Teams are listed by median gap, fastest first;
 * each keeps the colour of its latest appearance.
 */
export function carPace(rounds: { round: number; label: string; digest: QualifyingDigest | null }[]): CarPace {
  const teams = new Map<string, TeamPace>();
  const out: PaceRound[] = [];
  rounds.forEach(({ round, label, digest }, i) => {
    const best = new Map<string, number>();
    for (const d of digest?.drivers ?? []) {
      if (d.best === null) continue;
      best.set(d.team, Math.min(best.get(d.team) ?? Infinity, d.best));
    }
    const fastest = best.size ? Math.min(...best.values()) : null;
    out.push({ round, label, sessionKey: digest?.sessionKey ?? null, fastest });
    for (const d of digest?.drivers ?? []) {
      let t = teams.get(d.team);
      if (!t) teams.set(d.team, (t = { team: d.team, colour: d.colour, gaps: Array(rounds.length).fill(null), times: Array(rounds.length).fill(null), median: null, fastest: 0 }));
      t.colour = d.colour;
      const time = best.get(d.team) ?? null;
      t.times[i] = time;
      t.gaps[i] = time !== null && fastest !== null ? ((time - fastest) / fastest) * 100 : null;
    }
  });
  for (const t of teams.values()) {
    t.median = median(t.gaps.filter((g): g is number => g !== null));
    t.fastest = t.gaps.filter((g) => g === 0).length;
  }
  const all = [...teams.values()].flatMap((t) => t.gaps.filter((g): g is number => g !== null));
  return { rounds: out, teams: [...teams.values()].sort((a, b) => (a.median ?? Infinity) - (b.median ?? Infinity)), ceiling: ceilingOf(all) };
}

/** Gridlines at round steps (0.25, 0.5 or 1 %), at most about `most` of them, down to the ceiling. */
export function roundTicks(ceiling: number, most: number): number[] {
  const step = [0.25, 0.5, 1, 2].find((s) => ceiling / s <= most + 1) ?? 2;
  const out: number[] = [];
  for (let t = 0; t <= ceiling + 1e-9; t += step) out.push(Number(t.toFixed(2)));
  return out;
}

/** A gap as a %: two decimals under 1 %, one above. */
export const gapPct = (g: number) => `${g < 0.995 ? g.toFixed(2) : g.toFixed(1)}%`;

/** A lap time, m:ss.sss. */
export const lapTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`;

/** A team's season in words: "typically fastest", "typically 0.26% back", "no times". */
export const typicalGap = (t: Pick<TeamPace, "median">) => (t.median === null ? "no times" : t.median === 0 ? "typically fastest" : `typically ${gapPct(t.median)} back`);

/** Line segments through the values that exist, as SVG points; a missing value breaks the line. */
export function lineSegments(values: (number | null)[], x: (i: number) => number, y: (v: number) => number): string[] {
  const out: string[] = [];
  let run: string[] = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (run.length) out.push(run.join(" "));
      run = [];
    } else run.push(`${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  });
  if (run.length) out.push(run.join(" "));
  return out;
}

/** A team in one round: the gap to the fastest car and its time, each null when it set none. */
export type PacePoint = { round: PaceRound; gap: number | null; time: number | null };
