"use client";

import { ClockPill } from "@/components/molecules/clock-pill";
import { formatCountdown } from "@/lib/timing/format";
import type { PracticeClock } from "@/lib/timing/session-clock";

/** The practice clock: time left in the session, which keeps running under a red flag. */
export function PracticeClockPill({ clock, name, live, time }: { clock: PracticeClock; name: string; live: boolean; time: number }) {
  const short = name.replace(/^Practice (\d)$/, "FP$1");
  let text: string;
  let tone: "on" | "stopped" | "" = "";
  switch (clock.state) {
    case "before":
      // A replay knows when it started; live, a delay is only announced in race control.
      text = clock.startsAt !== null && !live ? `${short} starts in ${formatCountdown(clock.startsAt - time)}` : `Before ${short}`;
      break;
    case "running":
      text = `${short} · ${formatCountdown(clock.remainingMs)} left`;
      tone = "on";
      break;
    case "red":
      text = `${short} · red flag · ${formatCountdown(clock.remainingMs)} left`;
      tone = "stopped";
      break;
    case "overrun":
      text = `${short} · running past its scheduled end`;
      tone = "on";
      break;
    case "over":
      text = `${short} over`;
  }
  return <ClockPill text={text} tone={tone} />;
}
