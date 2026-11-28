import Link from "next/link";
import styles from "./season-tabs.module.css";
import { buttonClass } from "@/components/atoms/button";

/** The season tabs, newest first; `end` is a link shown at the far end of the row. */
export function SeasonTabs({ years, current, href, end }: { years: number[]; current: number; href: (year: number) => string; end?: { href: string; label: string } }) {
  return (
    <nav aria-label="Season" className={styles.tabs}>
      {years.map((year) => (
        <Link key={year} href={href(year)} className={buttonClass("tab")} aria-current={year === current ? "page" : undefined}>{year}</Link>
      ))}
      {end && <Link href={end.href} className={buttonClass("tab", styles.end)}>{end.label}</Link>}
    </nav>
  );
}
