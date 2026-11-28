import Link from "next/link";
import { SEASON_VIEWS, seasonHref, type SeasonView } from "@/lib/season/views";
import { buttonClass } from "@/components/atoms/button";
import styles from "./season-view-tabs.module.css";

/** A tab per analysis. Links, so a view has its own address to share, and the page stays where it is when switching. */
export function SeasonViewTabs({ year, current }: { year: number; current: SeasonView }) {
  return (
    <nav aria-label="Season analysis" className={styles.tabs}>
      {SEASON_VIEWS.map((view) => (
        <Link key={view.id} href={seasonHref(year, view.id)} scroll={false} className={buttonClass("tab")} aria-current={view.id === current ? "page" : undefined}>
          {view.label}
        </Link>
      ))}
    </nav>
  );
}
