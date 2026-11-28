import { pillClass } from "@/components/atoms/pill";

/** A session clock in a pill: green while running, red while stopped. */
export function ClockPill({ text, tone }: { text: string; tone: "on" | "stopped" | "" }) {
  return (
    <span className={pillClass("plain", { clock: true, state: tone })} role="timer" aria-label={`Session clock: ${text}`}>
      {text}
    </span>
  );
}
