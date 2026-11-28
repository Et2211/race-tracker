import styles from "./diverging-bar.module.css";

/**
 * A value as a bar from a centre line: right of it for a positive value, left for a negative one,
 * scaled so `max` fills half the track. The number is shown next to it by the caller; the bar is
 * hidden from screen readers.
 */
export function DivergingBar({ value, max, colour }: { value: number; max: number; colour: string }) {
  const half = max > 0 ? (Math.min(Math.abs(value), max) / max) * 50 : 0;
  return (
    <span className={styles.track} aria-hidden="true">
      <span className={styles.centre} />
      {value !== 0 && <span className={styles.bar} style={{ background: colour, width: `${half}%`, left: value > 0 ? "50%" : `${50 - half}%` }} />}
    </span>
  );
}
