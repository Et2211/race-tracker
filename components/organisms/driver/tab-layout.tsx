import styles from "./tab-layout.module.css";

/** A driver focus tab's content, its parts stacked. */
export function TabBody({ children }: { children: React.ReactNode }) {
  return <div className={styles.body}>{children}</div>;
}
