import type { SessionKind } from "@/lib/session/types";
import type { JumpTarget } from "@/lib/replay/timeline";
import { formatClock, formatCountdown } from "@/lib/timing/format";
import { startPhaseText, type StartPhase } from "./race-start";

/** Jumping to a qualifying phase lands this long before its start, to see the pit exit open. */
export const PHASE_LEAD_MS = 10_000;

/** "SQ" for sprint qualifying, "Q" otherwise. */
export const qualifyingPrefix = (sessionName: string) => (sessionName.startsWith("Sprint") ? "SQ" : "Q");

/** The phase or lap being shown at `time`; a qualifying phase counts from the moment a jump lands, just before it starts. */
export function currentTarget(targets: JumpTarget[], kind: SessionKind, time: number): JumpTarget | undefined {
  return [...targets].reverse().find((target) => target.t <= time + (kind === "qualifying" ? PHASE_LEAD_MS : 0) + 500);
}

/** The race's lap pill: "Lap 12 / 57", "Lap 12" live with no planned total (or past it), or the grid before the start. */
export function lapPillText({ beforeStart, start, time, lap, live, totalLaps }: { beforeStart: boolean; start: StartPhase | null; time: number; lap: number; live: boolean; totalLaps: number | null }): string {
  if (beforeStart) return start ? startPhaseText(start, time, formatCountdown) : "Before the start · grid and formation lap";
  if (live) return totalLaps && lap <= totalLaps ? `Lap ${lap} / ${totalLaps}` : `Lap ${lap}`;
  return `Lap ${lap} / ${totalLaps ?? "?"}`;
}

/** What screen readers hear for the scrubber: where the session is, to the nearest 10 s, so playback doesn't chatter. */
export function scrubberText({ kind, beforeStart, lap, totalLaps = null, sessionName, targetLabel, time }: { kind: SessionKind; beforeStart: boolean; lap: number; totalLaps?: number | null; sessionName: string; targetLabel: string | undefined; time: number }): string {
  const where = kind === "race" ? (beforeStart ? "before the start" : `lap ${lap}${totalLaps ? ` of ${totalLaps}` : ""}`) : kind === "practice" ? sessionName : (targetLabel ?? "before the start");
  return `${where}, ${formatClock(Math.floor(time / 10_000) * 10_000)} UTC`;
}
