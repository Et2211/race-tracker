import styles from "./toolbar-spacer.module.css";

/** Pushes what follows to the end of a toolbar row. */
export function ToolbarSpacer() {
  return <span className={styles.spacer} />;
}
