import Link from "next/link";
import { cx } from "@/lib/class-names";
import { roundAction } from "@/lib/home/calendar";
import type { HomeMeeting } from "@/lib/home/data";
import { raceOfSessionHref } from "@/lib/season/links";
import styles from "./round-action.module.css";

/**
 * A round's buttons: once its race can be replayed, "▶ Replay" and "Stats" (the race in detail); before
 * then, "▶ Watch qualifying" or whatever has run, or why there is nothing to watch yet.
 */
export function RoundAction({ meeting: meeting, year }: { meeting: HomeMeeting; year: number }) {
  const action = roundAction(meeting);
  if (action.kind === "off") return <span className={cx(styles.action, styles.off)}>{action.text}</span>;
  if (action.session.name !== "Race") {
    return (
      <Link href={`/session/${action.session.sessionKey}`} className={styles.action} aria-label={`${action.label}: ${meeting.name}`}>
        <span aria-hidden="true">▶</span> {action.label}
      </Link>
    );
  }
  return (
    <div className={styles.pair}>
      <Link href={`/session/${action.session.sessionKey}`} className={styles.action} aria-label={`Replay the race: ${meeting.name}`}>
        <span aria-hidden="true">▶</span> Replay
      </Link>
      {/* Goes through the session route, which finds the race's round in the season analysis. */}
      <Link href={raceOfSessionHref(year, action.session.sessionKey)} className={cx(styles.action, styles.stats)} aria-label={`Race stats: ${meeting.name}`} prefetch={false}>
        Stats
      </Link>
    </div>
  );
}
