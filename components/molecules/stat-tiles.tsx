import styles from "./stat-tiles.module.css";

/** Tiles in a row, wrapping as the panel narrows. */
export function StatTiles({ children }: { children: React.ReactNode }) {
  return <div className={styles.tiles}>{children}</div>;
}
