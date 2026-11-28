"use client";

import { ClockPill } from "@/components/molecules/clock-pill";
import { formatCountdown } from "@/lib/timing/format";
import type { QualifyingClock } from "@/lib/timing/session-clock";

/** The qualifying clock, as the TV graphic shows it: time left in the phase, or the break. */
export function QualifyingClockPill({ clock, prefix, live, time }: { clock: QualifyingClock; prefix: string; live: boolean; time: number }) {
  let text: string;
  let tone: "on" | "stopped" | "" = "";
  switch (clock.state) {
    case "before":
      text = clock.startsAt !== null && !live ? `${prefix}1 starts in ${formatCountdown(clock.startsAt - time)}` : `Before ${prefix}1`;
      break;
    case "running":
      text = `${prefix}${clock.phase} · ${formatCountdown(clock.remainingMs)} left`;
      tone = "on";
      break;
    case "stopped":
      text = `${prefix}${clock.phase} · clock stopped · ${formatCountdown(clock.remainingMs)} left`;
      tone = "stopped";
      break;
    case "break":
      // A replay knows when the next phase started; live, it is announced in race control.
      text = clock.startsAt !== null && !live ? `${prefix}${clock.finished} over · ${prefix}${clock.next} starts in ${formatCountdown(clock.startsAt - time)}` : `${prefix}${clock.finished} over · ${prefix}${clock.next} next`;
      break;
    case "over":
      text = "Qualifying over";
  }
  return <ClockPill text={text} tone={tone} />;
}
