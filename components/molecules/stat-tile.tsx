import styles from "./stat-tile.module.css";

/** A headline number in a small card: what it is, the number, and a line under it. */
export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className={`inset ${styles.tile}`}>
      <div className="hd">{label}</div>
      <div className={styles.value}>{value}</div>
      {sub && <div className="note">{sub}</div>}
    </div>
  );
}
