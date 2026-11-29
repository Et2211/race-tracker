import Link from "next/link";
import { buttonClass } from "@/components/atoms/button";
import styles from "./view-tabs.module.css";

/** A tab per view of a page. Links, so a view has its own address to share, and the page stays where it is when switching. */
export function ViewTabs<Id extends string>({ label, views, current, href }: { label: string; views: readonly { id: Id; label: string }[]; current: Id; href: (view: Id) => string }) {
  return (
    <nav aria-label={label} className={styles.tabs}>
      {views.map((view) => (
        <Link key={view.id} href={href(view.id)} scroll={false} className={buttonClass("tab")} aria-current={view.id === current ? "page" : undefined}>
          {view.label}
        </Link>
      ))}
    </nav>
  );
}
