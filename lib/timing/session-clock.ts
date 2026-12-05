import type { Lap, RaceControl, Session } from "@/lib/openf1/types";
import type { Phase } from "./qualifying";

/**
 * The qualifying clock: how long is left in the running phase, from race control's markers.
 * SESSION STARTED starts or restarts a phase's clock, SESSION ABORTED or a red flag stops it,
 * SESSION FINISHED ends the phase. A phase's length comes from the data when it ran to the end
 * (the clock time it actually ran), else from the format: Q1 18, Q2 15, Q3 13 minutes (12
 * before 2026); sprint qualifying 12, 10, 8.
 */
export type QualifyingClock =
  | { state: "before"; phase: Phase; startsAt: number | null; announced: number | null }
  | { state: "running"; phase: Phase; remainingMs: number }
  | { state: "stopped"; phase: Phase; remainingMs: number; announced: number | null }
  | { state: "break"; finished: Phase; next: Phase; startsAt: number | null; announced: number | null }
  | { state: "over" };
/*
 * `startsAt` is when the phase did start, from the whole session's messages (a replay knows it).
 * `announced` is when race control had said by then that it would start or restart ("Q3 WILL START
 * AT 18:54", "Q2 WILL RESUME AT 18:38", local time): all there is to count down to live, as
 * OpenF1 carries no session clock.
 */

const MIN = 60_000;
export function phaseLength(phase: Phase, sprint: boolean, year: number): number {
  if (sprint) return [12, 10, 8][phase - 1] * MIN;
  return [18, 15, year >= 2026 ? 13 : 12][phase - 1] * MIN;
}

type Marker = { t: number; phase: Phase | null; kind: "start" | "stop" | "finish" };

function markers(raceControl: RaceControl[]): Marker[] {
  const out: Marker[] = [];
  let lastPhase: Phase | null = null;
  for (const message of raceControl) {
    const phase: Phase | null = message.qualifying_phase === 1 || message.qualifying_phase === 2 || message.qualifying_phase === 3 ? message.qualifying_phase : lastPhase;
    const time = Date.parse(message.date);
    if (message.message === "SESSION STARTED") out.push({ t: time, phase, kind: "start" });
    else if (message.message === "SESSION ABORTED" || message.flag === "RED") out.push({ t: time, phase, kind: "stop" });
    else if (message.message === "SESSION FINISHED") out.push({ t: time, phase, kind: "finish" });
    else continue;
    lastPhase = phase;
  }
  return out.sort((first, second) => first.t - second.t);
}

/** Per phase: when it ran ([start, end) stretches), and when it finished. */
function phaseRuns(raceControl: RaceControl[]) {
  const runs = new Map<Phase, { stretches: [number, number][]; finishedAt: number | null; finishedRunning: boolean }>();
  let open: { phase: Phase; from: number } | null = null;
  for (const marker of markers(raceControl)) {
    if (marker.phase === null) continue;
    const run = runs.get(marker.phase) ?? { stretches: [], finishedAt: null, finishedRunning: false };
    runs.set(marker.phase, run);
    if (marker.kind === "start") {
      if (!open) open = { phase: marker.phase, from: marker.t };
    } else {
      if (open && open.phase === marker.phase) {
        run.stretches.push([open.from, marker.t]);
        if (marker.kind === "finish") run.finishedRunning = true;
        open = null;
      }
      if (marker.kind === "finish") run.finishedAt = marker.t;
    }
  }
  if (open) runs.get(open.phase)!.stretches.push([open.from, Infinity]);
  return runs;
}

/** "Q3 WILL START AT 18:54", "SQ1 WILL RESUME AT 16:26", "SESSION WILL START AT 12:50": the phase named (null for the session) and the local time. */
const ANNOUNCED = /^(?:S?Q([123])|SESSION) WILL (?:START|RESUME) AT (\d{1,2}:\d{2})/;
const CALLED_OFF = /^S?Q([123]) WILL NOT BE RESUMED/;

/**
 * When race control last said, between `since` and `time`, that `phase` would start or restart:
 * null if it hasn't, or has since said it won't. Only announcements after `since` (the stop, or the
 * end of the phase before) count, so an earlier stoppage's time is never shown again.
 */
function announcedStart(raceControl: RaceControl[], phase: Phase, since: number, time: number, gmtOffset: string | undefined): number | null {
  let announced: number | null = null;
  for (const row of raceControl) {
    const sent = Date.parse(row.date);
    if (sent < since || sent > time) continue;
    const off = CALLED_OFF.exec(row.message);
    if (off && Number(off[1]) === phase) {
      announced = null;
      continue;
    }
    const match = ANNOUNCED.exec(row.message);
    if (!match || (match[1] !== undefined && Number(match[1]) !== phase) || !gmtOffset) continue;
    announced = localTimeNear(match[2], gmtOffset, sent) ?? announced;
  }
  return announced;
}

export function qualifyingClock(raceControl: RaceControl[], time: number, sprint: boolean, year: number, gmtOffset?: string): QualifyingClock {
  const runs = phaseRuns(raceControl);
  const startOf = (phase: Phase) => runs.get(phase)?.stretches[0]?.[0] ?? null;
  for (const phase of [1, 2, 3] as Phase[]) {
    const run = runs.get(phase);
    const start = startOf(phase);
    if (start === null || time < start) {
      if (phase === 1) return { state: "before", phase: 1, startsAt: start, announced: announcedStart(raceControl, 1, -Infinity, time, gmtOffset) };
      const finished = (phase - 1) as Phase;
      const since = runs.get(finished)?.finishedAt ?? -Infinity;
      return { state: "break", finished, next: phase, startsAt: start, announced: announcedStart(raceControl, phase, since, time, gmtOffset) };
    }
    if (run!.finishedAt !== null && time >= run!.finishedAt) continue; // this phase is over; look at the next
    const ranMs = run!.stretches.reduce((sum, [from, to]) => sum + Math.max(0, Math.min(to, time) - from), 0);
    const total = run!.finishedRunning ? run!.stretches.reduce((sum, [from, to]) => sum + (to - from), 0) : phaseLength(phase, sprint, year);
    const remainingMs = Math.max(0, total - ranMs);
    if (run!.stretches.some(([from, to]) => time >= from && time < to)) return { state: "running", phase, remainingMs };
    // Stopped since the end of the last stretch that ran.
    const stoppedAt = Math.max(...run!.stretches.map(([, to]) => to).filter((to) => to <= time));
    return { state: "stopped", phase, remainingMs, announced: announcedStart(raceControl, phase, stoppedAt, time, gmtOffset) };
  }
  return { state: "over" };
}

/**
 * The practice clock: how long is left in the session. Unlike qualifying, a red flag does not stop
 * it, so the session ends at its scheduled time whatever happens on track, with two exceptions
 * race control announces: a start moved to a new time ("SESSION WILL START AT 12:50", local time)
 * keeps the full length from then, and "FREE PRACTICE 1 WILL BE EXTENDED BY (A FURTHER) 4 MINUTES"
 * adds time. Only what race control had said by `t` counts, as on the TV clock. Cars still running
 * well past the end with no extension announced are reported as that, not as a made-up time.
 * Returns null for
 * sessions longer than two hours (pre-season testing, with its lunch break), whose clock this does
 * not model.
 */
export type PracticeClock =
  | { state: "before"; startsAt: number | null }
  | { state: "running" | "red"; remainingMs: number }
  /** Still running well after the time it should have ended, with no extension announced. */
  | { state: "overrun" }
  | { state: "over" };

const MAX_PRACTICE_MS = 120 * MIN;
/** The chequered flag arrives within seconds of the clock reaching zero; give it this long. */
const OVERRUN_AFTER_MS = 30_000;

/** "HH:MM" local time at the circuit, as a timestamp: the one nearest to `near`. */
function localTimeNear(hhmm: string, gmtOffset: string, near: number): number | null {
  const parts = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  const match = /^(-)?(\d{1,2}):(\d{2})/.exec(gmtOffset);
  if (!parts || !match) return null;
  const offsetMs = (match[1] ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) * MIN;
  const localNear = new Date(near + offsetMs);
  const day = Date.UTC(localNear.getUTCFullYear(), localNear.getUTCMonth(), localNear.getUTCDate());
  const at = day + (Number(parts[1]) * 60 + Number(parts[2])) * MIN - offsetMs;
  // The announced time is within hours of the plan, so pick the day that puts it closest.
  return [at - 86_400_000, at, at + 86_400_000].reduce((closest, candidate) => (Math.abs(candidate - near) < Math.abs(closest - near) ? candidate : closest));
}

export function practiceClock(session: Pick<Session, "date_start" | "date_end" | "gmt_offset">, raceControl: RaceControl[], time: number): PracticeClock | null {
  const plannedStart = Date.parse(session.date_start);
  const length = Date.parse(session.date_end) - plannedStart;
  if (!(length > 0) || length > MAX_PRACTICE_MS) return null;
  const rows = [...raceControl].sort((first, second) => Date.parse(first.date) - Date.parse(second.date));
  let start = plannedStart;
  let extraMs = 0;
  let state: "before" | "running" | "red" | "over" = "before";
  for (const row of rows) {
    if (Date.parse(row.date) > time) break;
    const moved = state === "before" ? /WILL START AT (\d{1,2}:\d{2})/.exec(row.message) : null;
    const extended = /EXTENDED BY (?:A FURTHER )?(\d+) MINUTE/.exec(row.message);
    if (moved) start = localTimeNear(moved[1], session.gmt_offset, plannedStart) ?? start;
    else if (extended) extraMs += Number(extended[1]) * MIN;
    else if (row.message === "SESSION STARTED") state = "running";
    else if (state === "before") continue;
    else if (row.message === "SESSION FINISHED" || row.flag === "CHEQUERED") state = "over";
    else if (row.message === "SESSION ABORTED" || row.flag === "RED") state = "red";
  }
  if (state === "before") {
    const started = rows.find((row) => row.message === "SESSION STARTED");
    return { state, startsAt: started ? Date.parse(started.date) : null };
  }
  if (state === "over") return { state };
  const endsAt = start + length + extraMs;
  // A red flag that runs out the clock ends the session with no chequered flag.
  if (state === "red" && time >= endsAt) return { state: "over" };
  if (state === "running" && time >= endsAt + OVERRUN_AFTER_MS) return { state: "overrun" };
  return { state, remainingMs: Math.max(0, endsAt - time) };
}

/**
 * Stretches of a qualifying session with nothing on track worth watching, which playback can
 * skip: each break between phases (from the last lap started before the flag being completed to
 * 20 s before the next phase), and each red-flag stoppage (from 30 s after the flag to 20 s
 * before the restart). Only stretches longer than a minute are returned.
 */
export function quietStretches(raceControl: RaceControl[], laps: Lap[]): [number, number][] {
  const runs = phaseRuns(raceControl);
  const out: [number, number][] = [];
  const lapEnds = laps.flatMap((lap) => (lap.date_start && lap.lap_duration !== null ? [{ start: Date.parse(lap.date_start), end: Date.parse(lap.date_start) + lap.lap_duration * 1000 }] : []));
  const phases = ([1, 2, 3] as Phase[]).filter((phase) => runs.get(phase)?.stretches.length);
  phases.forEach((phase, index) => {
    const run = runs.get(phase)!;
    // Red-flag stoppages within the phase.
    for (let index = 0; index + 1 < run.stretches.length; index++) out.push([run.stretches[index][1] + 30_000, run.stretches[index + 1][0] - 20_000]);
    // The break before the next phase, once the last cars have finished their final laps.
    const next = phases[index + 1];
    if (next !== undefined && run.finishedAt !== null) {
      // Laps under way at the flag end within a couple of minutes; slow laps back to the pits (or
      // laps with no time) may not, so nothing later than three minutes after the flag counts.
      const finalLaps = lapEnds.filter((lapEnd) => lapEnd.start < run.finishedAt! && lapEnd.end <= run.finishedAt! + 180_000).map((lapEnd) => lapEnd.end);
      const last = Math.max(run.finishedAt, ...finalLaps);
      out.push([last + 15_000, runs.get(next)!.stretches[0][0] - 20_000]);
    }
  });
  return out.filter(([from, to]) => to - from > 60_000);
}
