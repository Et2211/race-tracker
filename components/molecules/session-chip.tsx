import Link from "next/link";
import { cx } from "@/lib/class-names";
import { shortSessionName } from "@/lib/home/calendar";
import type { CatalogSession } from "@/lib/session/catalog";
import styles from "./session-chip.module.css";

/**
 * One session of a round. "replay" and "live" link to it; "unavailable" is its name only (not run
 * yet, or results not final), dashed for practice. `long` shows the full name ("Qualifying")
 * rather than the short one ("Quali"); `current` marks the session a panel is about.
 */
export function SessionChip({ session, state, long = false, current = false }: { session: CatalogSession; state: "replay" | "live" | "unavailable"; long?: boolean; current?: boolean }) {
  const name = long ? session.name : shortSessionName(session.name);
  if (state === "replay") {
    return <Link href={`/session/${session.sessionKey}`} className={cx(styles.chip, styles.link)} title={`Watch ${session.name}`}>{name}</Link>;
  }
  if (state === "live") {
    return <Link href={`/live/${session.sessionKey}`} className={cx(styles.chip, styles.link, styles.live)} title={`${session.name}: watch live`}>{name} · live</Link>;
  }
  const title = long ? undefined : session.upcoming ? `${session.name}: not run yet` : `${session.name}: results not final yet`;
  return <span className={cx(styles.chip, current && styles.current, !long && session.notStored && styles.practice)} title={title}>{name}</span>;
}
