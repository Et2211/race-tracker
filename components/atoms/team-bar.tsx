import styles from "./team-bar.module.css";

/** The thin upright stripe of a team's colour beside a driver; `height`/`width` in px where it is smaller. */
export function TeamBar({ colour, height, width }: { colour: string; height?: number; width?: number }) {
  return <span className={styles.bar} style={{ background: colour, height, width }} />;
}
