import styles from "./score-bar.module.css";

/**
 * Two counts and a bar split between them: how often each of two drivers came out ahead. The first
 * driver's share is in `colour`, the second's in grey; the counts are in the text, and screen
 * readers hear `spoken` instead of the bar.
 */
export function ScoreBar({ first, second, colour, spoken }: { first: number; second: number; colour: string; spoken: string }) {
  const total = first + second;
  return (
    <span className={styles.score}>
      <span className="sr-only">{spoken}</span>
      <span className={`num ${styles.first}`} aria-hidden="true">{first}</span>
      <span className={styles.bar} aria-hidden="true">
        {total > 0 && <span style={{ width: `${(first / total) * 100}%`, background: colour }} />}
      </span>
      <span className={`num ${styles.second}`} aria-hidden="true">{second}</span>
    </span>
  );
}
