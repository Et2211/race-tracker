import { Eyebrow } from "@/components/atoms/eyebrow";
import { panelClass } from "@/components/atoms/panel";
import styles from "./hero.module.css";

/**
 * The big card at the top of the homepage: a red label, a heading, a line under it, then whatever
 * the card adds (`children`), with an optional `figure` (a circuit) beside it.
 */
export function Hero({ titleId, eyebrow, title, sub, meta, figure, children }: {
  titleId?: string;
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  sub?: React.ReactNode;
  meta?: React.ReactNode;
  figure?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className={panelClass(styles.hero)} aria-labelledby={titleId}>
      <div className={styles.copy}>
        <Eyebrow tone="red">{eyebrow}</Eyebrow>
        <h2 id={titleId} className={styles.title}>{title}</h2>
        {sub && <p className={styles.sub}>{sub}</p>}
        {meta && <p className={`muted ${styles.meta}`}>{meta}</p>}
        {children}
      </div>
      {figure && <figure className={styles.figure}>{figure}</figure>}
    </section>
  );
}

/** A driver's racing number beside their name in a hero heading. */
export function HeroNumber({ children }: { children: React.ReactNode }) {
  return <span className={styles.number}>{children}</span>;
}
