import styles from "./map-legend.module.css";

/** The key to the track map. */
export function MapLegend() {
  return (
    <div className="legend">
      <span><i className={styles.line} style={{ background: "var(--s1)" }} />Sector 1</span>
      <span><i className={styles.line} style={{ background: "var(--s2)" }} />Sector 2</span>
      <span><i className={styles.line} style={{ background: "var(--s3)" }} />Sector 3</span>
      <span><i className={`${styles.line} ${styles.flagged}`} />Flagged sector</span>
      <span><i className={`${styles.dot} ${styles.stopped}`} />Stopped car</span>
      <span><i className={`${styles.dot} ${styles.selected}`} />Selected driver</span>
      <span><i className={`${styles.dot} ${styles.team}`} />Team colour</span>
    </div>
  );
}
