import Link from "next/link";
import styles from "./season-tabs.module.css";
import { buttonClass } from "@/components/atoms/button";

/** The season tabs, newest first; `end` is a link shown at the far end of the row. */
export function SeasonTabs({ years, current, href, end }: { years: number[]; current: number; href: (year: number) => string; end?: { href: string; label: string } }) {
  return (
    <nav aria-label="Season" className={styles.tabs}>
      {years.map((y) => (
        <Link key={y} href={href(y)} className={buttonClass("tab")} aria-current={y === current ? "page" : undefined}>{y}</Link>
      ))}
      {end && <Link href={end.href} className={buttonClass("tab", styles.end)}>{end.label}</Link>}
    </nav>
  );
}
