import Link from "next/link";
import styles from "./season-tabs.module.css";

/** The season tabs, newest first; `end` is a link shown at the far end of the row. */
export function SeasonTabs({ years, current, href, end }: { years: number[]; current: number; href: (year: number) => string; end?: { href: string; label: string } }) {
  return (
    <nav aria-label="Season" className={styles.tabs}>
      {years.map((y) => (
        <Link key={y} href={href(y)} className="tab" aria-current={y === current ? "page" : undefined}>{y}</Link>
      ))}
      {end && <Link href={end.href} className={`tab ${styles.end}`}>{end.label}</Link>}
    </nav>
  );
}
