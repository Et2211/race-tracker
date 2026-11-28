import styles from "./panel.module.css";

/** The line under a panel's heading. */
export function Lede({ children }: { children: React.ReactNode }) {
  return <p className={styles.lede}>{children}</p>;
}
