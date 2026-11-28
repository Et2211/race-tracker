import Link from "next/link";
import { cx } from "@/lib/class-names";
import { roundAction } from "@/lib/home/calendar";
import type { HomeMeeting } from "@/lib/home/data";
import styles from "./round-action.module.css";

/** "▶ Watch the race", or why there is nothing to watch yet. */
export function RoundAction({ meeting: meeting }: { meeting: HomeMeeting }) {
  const action = roundAction(meeting);
  if (action.kind === "off") return <span className={cx(styles.action, styles.off)}>{action.text}</span>;
  return (
    <Link href={`/session/${action.session.sessionKey}`} className={styles.action} aria-label={`${action.label}: ${meeting.name}`}>
      <span aria-hidden="true">▶</span> {action.label}
    </Link>
  );
}
