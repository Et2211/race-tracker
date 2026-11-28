import styles from "./toolbar-row.module.css";

/** A line of controls in a toolbar, wrapping as needed. Its children must stay direct children (the sync body spans it). */
export function ToolbarRow({ children }: { children: React.ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
