import styles from "./chart.module.css";

/** One line of a tooltip: a colour mark, a name and a value. */
export function TooltipRow({ style, children }: { style?: React.CSSProperties; children: React.ReactNode }) {
  return <div className={styles.row} style={style}>{children}</div>;
}
