import { cx } from "@/lib/class-names";
import styles from "./sector-time.module.css";

/** The key to the marks: "◆ purple fastest overall", "▲ green personal best". */
export function MarkLegend() {
  return (
    <>
      <span><span className={cx(styles.time, styles.purple, styles.inline)}><span className={styles.cue} aria-hidden="true">◆</span>purple</span> fastest overall</span>
      <span><span className={cx(styles.time, styles.green, styles.inline)}><span className={styles.cue} aria-hidden="true">▲</span>green</span> personal best</span>
    </>
  );
}
