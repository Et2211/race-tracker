import styles from "./countdown.module.css";

export type CountdownParts = { d: number; h: number; m: number; s: number };
const UNITS = { d: "days", h: "hours", m: "min", s: "sec" } as const;
const two = (n: number) => String(n).padStart(2, "0");

/** Days, hours, minutes and seconds to go, each in its own box; dashes until the time is known. */
export function Countdown({ parts }: { parts: CountdownParts | null }) {
  return (
    <div className={styles.countdown} role="timer" aria-label={parts ? `${parts.d} days ${parts.h} hours ${parts.m} minutes to go` : "Countdown"}>
      {(["d", "h", "m", "s"] as const).map((k) => (
        <div key={k} className={styles.cell}>
          <span className={styles.num}>{parts ? (k === "d" ? parts[k] : two(parts[k])) : "–"}</span>
          <span className={styles.unit}>{UNITS[k]}</span>
        </div>
      ))}
    </div>
  );
}
