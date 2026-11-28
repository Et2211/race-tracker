import styles from "./chip-row.module.css";

/** Chips side by side, wrapping onto more lines as needed. */
export function ChipRow({ children }: { children: React.ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
