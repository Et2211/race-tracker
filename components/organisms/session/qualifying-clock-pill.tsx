"use client";

import { ClockPill } from "@/components/molecules/clock-pill";
import { formatCountdown } from "@/lib/timing/format";
import type { QualifyingClock } from "@/lib/timing/session-clock";

/**
 * The qualifying clock, as the TV graphic shows it: time left in the phase, or the break. Live,
 * the only start times known are those race control announces; a replay also knows when each
 * phase did start.
 */
export function QualifyingClockPill({ clock, prefix, live, time }: { clock: QualifyingClock; prefix: string; live: boolean; time: number }) {
  // "in 3:12", or "now" once the time has come and the start hasn't happened yet.
  const until = (at: number) => (at > time ? `in ${formatCountdown(at - time)}` : "now");
  let text: string;
  let tone: "on" | "stopped" | "" = "";
  switch (clock.state) {
    case "before": {
      const at = live ? clock.announced : (clock.startsAt ?? clock.announced);
      text = at !== null ? `${prefix}1 starts ${until(at)}` : `Before ${prefix}1`;
      break;
    }
    case "running":
      text = `${prefix}${clock.phase} · ${formatCountdown(clock.remainingMs)} left`;
      tone = "on";
      break;
    case "stopped":
      text = `${prefix}${clock.phase} · clock stopped · ${formatCountdown(clock.remainingMs)} left${clock.announced !== null ? ` · resumes ${until(clock.announced)}` : ""}`;
      tone = "stopped";
      break;
    case "break": {
      const at = live ? clock.announced : (clock.startsAt ?? clock.announced);
      text = at !== null ? `${prefix}${clock.finished} over · ${prefix}${clock.next} starts ${until(at)}` : `${prefix}${clock.finished} over · ${prefix}${clock.next} next`;
      break;
    }
    case "over":
      text = "Qualifying over";
  }
  return <ClockPill text={text} tone={tone} />;
}
