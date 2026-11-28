import styles from "./alert-title.module.css";

/** An alert's headline, in large condensed type. */
export function AlertTitle({ children }: { children: React.ReactNode }) {
  return <div className={styles.title}>{children}</div>;
}
