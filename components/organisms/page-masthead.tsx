import Link from "next/link";
import { BackLink } from "@/components/atoms/back-link";
import { Eyebrow } from "@/components/atoms/eyebrow";
import styles from "./page-masthead.module.css";

/**
 * The top of a page: an optional back link ("← All sessions", or to the page above), the site name (a link home, except on the
 * homepage), the page title, an optional line under it, and an optional side, such as a
 * session's status pills.
 */
export function PageMasthead({ title, sub, back = false, home = true, aside }: { title: React.ReactNode; sub?: React.ReactNode; back?: boolean | { href: string; label: string }; home?: boolean; aside?: React.ReactNode }) {
  return (
    <header className={styles.masthead}>
      <div>
        {back && (back === true ? <BackLink /> : <BackLink href={back.href} label={back.label} />)}
        <Eyebrow tone="red">{home ? <Link href="/" className={styles.home}>Speed Trace</Link> : "Speed Trace"}</Eyebrow>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {aside}
    </header>
  );
}
