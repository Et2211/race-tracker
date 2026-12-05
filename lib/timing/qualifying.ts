import type { Lap, RaceControl } from "@/lib/openf1/types";

export type Phase = 1 | 2 | 3;
export type Mark = "purple" | "green" | null;

export type QualifyingRow = {
  driver: number;
  position: number;
  lap: number;
  sectors: [number, number, number];
  marks: [Mark, Mark, Mark];
  /** Seconds behind the fastest lap of the phase; 0 for the fastest. */
  gap: number;
};

export type QualifyingPhase = {
  phase: Phase;
  rows: QualifyingRow[];
  /** Drivers with no valid timed lap in this phase. */
  noTime: number[];
  /**
   * Rows after this position are eliminated (or, while the phase runs, in the drop zone). Null when
   * nobody is: the final phase, practice, or fewer timed laps than places going through.
   */
  cutAfter: number | null;
  /** True once the phase's result stands: the next phase has started, or laps begun before the flag have had time to finish. */
  decided: boolean;
};

export type IdealLap = { total: number; sectors: { time: number; driver: number }[] };

/** Start time of each phase: the first "SESSION STARTED" carrying that qualifying_phase. */
export function phaseStarts(raceControl: RaceControl[]): Partial<Record<Phase, number>> {
  const starts: Partial<Record<Phase, number>> = {};
  for (const row of raceControl) {
    const phase = row.qualifying_phase;
    if (row.message !== "SESSION STARTED" || (phase !== 1 && phase !== 2 && phase !== 3)) continue;
    const time = Date.parse(row.date);
    if (starts[phase] === undefined || time < starts[phase]!) starts[phase] = time;
  }
  return starts;
}

export type DeletedLap = { driver: number; lapNumber: number | null; time: number | null };

const DELETED = /^CAR (\d+) \([A-Z]{3}\) (?:TIME (\d+):(\d+\.\d+) |LAP )DELETED\b.*?\bLAP (\d+)\b/;
const REINSTATED = /^CAR (\d+) \([A-Z]{3}\) TIME (\d+):(\d+\.\d+) WILL BE REINSTATED/;

/**
 * Laps deleted by race control (track limits and similar). The lap data itself has no
 * deleted flag, so these messages are the only source. Reinstated times are removed again.
 */
export function deletedLaps(raceControl: RaceControl[]): DeletedLap[] {
  const out: DeletedLap[] = [];
  for (const row of raceControl) {
    const del = DELETED.exec(row.message);
    if (del) {
      out.push({
        driver: Number(del[1]),
        time: del[2] ? Number(del[2]) * 60 + Number(del[3]) : null,
        lapNumber: Number(del[4]),
      });
      continue;
    }
    const back = REINSTATED.exec(row.message);
    if (back) {
      const time = Number(back[2]) * 60 + Number(back[3]);
      const index = out.findIndex((deletedLap) => deletedLap.driver === Number(back[1]) && deletedLap.time !== null && Math.abs(deletedLap.time - time) < 0.0005);
      if (index >= 0) out.splice(index, 1);
    }
  }
  return out;
}

export function isDeleted(lap: Lap, deleted: DeletedLap[]): boolean {
  return deleted.some((deletedLap) => {
    if (deletedLap.driver !== lap.driver_number) return false;
    // A quoted time identifies the lap exactly; otherwise fall back to the lap number.
    if (deletedLap.time !== null) return lap.lap_duration !== null && Math.abs(lap.lap_duration - deletedLap.time) < 0.0005;
    return deletedLap.lapNumber === lap.lap_number;
  });
}

type TimedLap = Lap & { date_start: string; lap_duration: number; duration_sector_1: number; duration_sector_2: number; duration_sector_3: number };

const isTimed = (lap: Lap): lap is TimedLap =>
  lap.date_start !== null &&
  lap.lap_duration !== null &&
  lap.duration_sector_1 !== null &&
  lap.duration_sector_2 !== null &&
  lap.duration_sector_3 !== null;

/** A lap begun just before the chequered flag still counts; none takes longer than this to finish. */
const LAST_LAPS_MS = 3 * 60_000;

/** When each phase ended: the first "SESSION FINISHED" carrying that qualifying_phase. */
function phaseEnds(raceControl: RaceControl[]): Partial<Record<Phase, number>> {
  const ends: Partial<Record<Phase, number>> = {};
  for (const row of raceControl) {
    const phase = row.qualifying_phase;
    if (row.message !== "SESSION FINISHED" || (phase !== 1 && phase !== 2 && phase !== 3) || ends[phase] !== undefined) continue;
    ends[phase] = Date.parse(row.date);
  }
  return ends;
}

/**
 * How many cars go through from a phase, by the format since 2006: ten reach Q3, and Q1 knocks out
 * half of the rest (22 cars: 6 out, 16 through; 20 cars: 5 and 15; 24 cars: 7 and 17). Null from Q3,
 * and when the field is too small to knock anyone out.
 */
export function goingThrough(phase: Phase, entrants: number): number | null {
  if (phase === 3 || entrants <= 10) return null;
  return phase === 2 ? 10 : entrants - Math.floor((entrants - 10) / 2);
}

function phaseOf(time: number, starts: Partial<Record<Phase, number>>): Phase | null {
  let phase: Phase | null = null;
  for (const candidate of [1, 2, 3] as const) if (starts[candidate] !== undefined && time >= starts[candidate]!) phase = candidate;
  return phase;
}

/**
 * Drivers out of qualifying, for leaving them off the map: those below the cut of the latest
 * phase whose result stands (Q1 or Q2), from then on. A driver who has set off on a lap since the
 * next phase started is in it, whatever the cut said (one more can go through, as at São Paulo).
 * `laps` are those begun by the moment shown; `field` is every driver in the session.
 */
export function knockedOut(phases: QualifyingPhase[], field: number[], laps: Lap[], raceControl: RaceControl[]): number[] {
  const settled = [...phases].reverse().find((phase) => phase.phase < 3 && phase.decided && phase.cutAfter !== null);
  if (!settled) return [];
  const through = new Set(settled.rows.filter((row) => row.position <= settled.cutAfter!).map((row) => row.driver));
  const next = phaseStarts(raceControl)[(settled.phase + 1) as Phase];
  if (next !== undefined) for (const lap of laps) if (lap.date_start && Date.parse(lap.date_start) >= next) through.add(lap.driver_number);
  return field.filter((driver) => !through.has(driver));
}

/**
 * Best laps per driver in each qualifying phase. `singlePhaseFrom` treats the whole session as one
 * phase starting then: practice, which has no phases or eliminations. `entrants` is the size of the
 * field (the session's drivers), which sets the cut before everyone has been out. `time` is the
 * moment shown (a replay's or live), for whether a phase just flagged is decided yet; by default, after the session.
 */
export function buildQualifying(laps: Lap[], raceControl: RaceControl[], { singlePhaseFrom, entrants = 0, time = Infinity }: { singlePhaseFrom?: number; entrants?: number; time?: number } = {}): { phases: QualifyingPhase[]; ideal: IdealLap | null } {
  const starts: Partial<Record<Phase, number>> = singlePhaseFrom !== undefined ? { 1: singlePhaseFrom } : phaseStarts(raceControl);
  const deleted = deletedLaps(raceControl);
  const valid = laps.filter(isTimed).filter((lap) => !lap.is_pit_out_lap && !isDeleted(lap, deleted));

  // Session-wide personal and overall bests per sector, from valid laps only.
  const personal = new Map<number, [number, number, number]>();
  const overall: { time: number; driver: number }[] = [1, 2, 3].map(() => ({ time: Infinity, driver: 0 }));
  for (const lap of valid) {
    const sectors = [lap.duration_sector_1, lap.duration_sector_2, lap.duration_sector_3];
    const pb = personal.get(lap.driver_number) ?? [Infinity, Infinity, Infinity];
    sectors.forEach((time, index) => {
      if (time < pb[index]) pb[index] = time;
      if (time < overall[index].time) overall[index] = { time, driver: lap.driver_number };
    });
    personal.set(lap.driver_number, pb);
  }

  const ends = singlePhaseFrom !== undefined ? {} : phaseEnds(raceControl);

  // Everyone who left the pits in a phase took part in it, timed lap or not.
  const participants: Record<Phase, Set<number>> = { 1: new Set(), 2: new Set(), 3: new Set() };
  for (const lap of laps) {
    if (!lap.date_start) continue;
    const phase = phaseOf(Date.parse(lap.date_start), starts);
    if (phase) participants[phase].add(lap.driver_number);
  }

  const phases = ([1, 2, 3] as const)
    .filter((phase) => starts[phase] !== undefined)
    .map((phase): QualifyingPhase => {
      const best = new Map<number, TimedLap>();
      for (const lap of valid) {
        if (phaseOf(Date.parse(lap.date_start), starts) !== phase) continue;
        const current = best.get(lap.driver_number);
        if (!current || lap.lap_duration < current.lap_duration) best.set(lap.driver_number, lap);
      }
      const ordered = [...best.values()].sort((first, second) => first.lap_duration - second.lap_duration);
      const fastest = [1, 2, 3].map((sector) =>
        Math.min(...ordered.map((lap) => [lap.duration_sector_1, lap.duration_sector_2, lap.duration_sector_3][sector - 1])),
      );
      const rows = ordered.map((lap, index): QualifyingRow => {
        const sectors: [number, number, number] = [lap.duration_sector_1, lap.duration_sector_2, lap.duration_sector_3];
        const pb = personal.get(lap.driver_number)!;
        const marks = sectors.map((time, index): Mark => (time === fastest[index] ? "purple" : time === pb[index] ? "green" : null)) as [Mark, Mark, Mark];
        return { driver: lap.driver_number, position: index + 1, lap: lap.lap_duration, sectors, marks, gap: lap.lap_duration - ordered[0].lap_duration };
      });
      const ended = ends[phase];
      const decided = (phase < 3 && starts[(phase + 1) as Phase] !== undefined) || (ended !== undefined && time >= ended + LAST_LAPS_MS);
      // The cut from the format, drawn once enough drivers have a time to have one below it.
      const advancing = singlePhaseFrom !== undefined ? null : goingThrough(phase, Math.max(entrants, participants[1].size));
      return {
        phase,
        rows,
        noTime: [...participants[phase]].filter((driver) => !best.has(driver)).sort((first, second) => first - second),
        cutAfter: advancing !== null && rows.length >= advancing ? advancing : null,
        decided,
      };
    });

  const ideal = overall.every((sector) => Number.isFinite(sector.time)) ? { total: overall.reduce((sum, sector) => sum + sector.time, 0), sectors: overall } : null;
  return { phases, ideal };
}
