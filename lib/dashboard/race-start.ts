import type { RaceControl } from "@/lib/openf1/types";

/**
 * Where a race is before lights out, from its schedule and race control. The formation lap starts
 * at the scheduled time (2026: lights out 3–4 minutes later in every race started on time); race
 * control moves it ("FORMATION LAP WILL START AT 14:10", local time), delays or suspends the start,
 * sends the field round behind the safety car, or aborts the start: "EXTRA FORMATION LAP", one per
 * aborted start, each taking a lap off the race (2026 Canada: two, 70 laps run as 68).
 */
export type StartPhase =
  | { kind: "countdown"; to: "formation" | "race"; at: number; extra: number }
  | { kind: "delayed"; extra: number }
  | { kind: "suspended"; extra: number }
  | { kind: "formation"; behindSafetyCar: boolean; extra: number };

/** "+04:00:00" or "-04:00:00" as milliseconds. */
function offsetMs(gmtOffset: string | undefined): number {
  const match = /^([+-])?(\d{1,2}):(\d{2})/.exec(gmtOffset ?? "");
  if (!match) return 0;
  return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) * 60_000;
}

/** A local "HH:MM" race control gives, as a time: that clock time on the day it was said, local to the track. */
export function localClock(hours: number, minutes: number, saidAt: number, gmtOffset: string | undefined): number {
  const offset = offsetMs(gmtOffset);
  const local = new Date(saidAt + offset);
  const at = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), hours, minutes) - offset;
  // A time just past midnight, said late in the evening, is the next day.
  return at < saidAt - 12 * 3_600_000 ? at + 86_400_000 : at;
}

/** The start phase at `time`, or null once the race is under way (`lightsOut` passed). */
export function startPhase({ raceControl, scheduled, lightsOut, time, gmtOffset }: { raceControl: RaceControl[]; scheduled: number; lightsOut: number; time: number; gmtOffset: string | undefined }): StartPhase | null {
  if (time >= lightsOut) return null;
  let target: { to: "formation" | "race"; at: number } = { to: "formation", at: scheduled };
  let held: "delayed" | "suspended" | null = null;
  let behindSafetyCar = false;
  let extra = 0;
  for (const message of raceControl) {
    const said = Date.parse(message.date);
    if (said > time) break;
    const text = message.message.toUpperCase();
    const newTime = /(FORMATION LAP|RACE) WILL START AT (\d{1,2})[:.](\d{2})/.exec(text);
    if (newTime) {
      target = { to: newTime[1] === "RACE" ? "race" : "formation", at: localClock(Number(newTime[2]), Number(newTime[3]), said, gmtOffset) };
      held = null;
    } else if (/^DELAYED START|START (IS )?DELAYED/.test(text)) held = "delayed";
    else if (/START(ING)? PROCEDURE SUSPENDED/.test(text)) held = "suspended";
    else if (/BEHIND (THE )?SAFETY CAR/.test(text) && /FORMATION/.test(text)) behindSafetyCar = true;
    else if (/EXTRA FORMATION LAP/.test(text)) {
      extra++;
      held = null;
    }
  }
  if (held) return { kind: held, extra };
  if (time < target.at && extra === 0) return { kind: "countdown", ...target, extra };
  return { kind: "formation", behindSafetyCar, extra };
}

const LAPS = ["", "one lap", "two laps", "three laps"];

/** The race pill before lights out: "Formation lap in 4:12", "Start aborted · extra formation lap"… */
export function startPhaseText(phase: StartPhase, time: number, countdown: (ms: number) => string): string {
  switch (phase.kind) {
    case "countdown":
      return `${phase.to === "race" ? "Race start" : "Formation lap"} in ${countdown(phase.at - time)}`;
    case "delayed":
      return "Start delayed";
    case "suspended":
      return "Start suspended";
    case "formation":
      if (phase.extra) return `Start aborted · extra formation lap${phase.extra > 1 ? ` (${phase.extra})` : ""}`;
      return phase.behindSafetyCar ? "Formation lap behind the safety car" : "Formation lap";
  }
}

/** What an aborted start means for the race, for the notice beside the flags. */
export const abortedStartText = (extra: number) =>
  `${extra > 1 ? `${extra} aborted starts` : "Aborted start"}: an extra formation lap${extra > 1 ? " each" : ""}, so the race is ${LAPS[extra] ?? `${extra} laps`} shorter.`;
