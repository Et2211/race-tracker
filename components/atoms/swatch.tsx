import styles from "./swatch.module.css";

/** A small square of a team's colour, beside its name. */
export function Swatch({ colour }: { colour: string }) {
  return <span className={styles.swatch} style={{ background: colour }} aria-hidden="true" />;
}
