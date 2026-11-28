import styles from "./hero-number.module.css";

/** A driver's racing number beside their name in a hero heading. */
export function HeroNumber({ children }: { children: React.ReactNode }) {
  return <span className={styles.number}>{children}</span>;
}
