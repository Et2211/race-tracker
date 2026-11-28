import styles from "./tab-columns.module.css";

/** Cards side by side, one under another on a narrow screen. */
export function TabColumns({ children }: { children: React.ReactNode }) {
  return <div className={styles.columns}>{children}</div>;
}
