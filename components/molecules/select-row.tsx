import styles from "./select-row.module.css";

/** Drop-downs side by side, wrapping onto more lines as needed. */
export function SelectRow({ children }: { children: React.ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
