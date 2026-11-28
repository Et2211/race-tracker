import { cx } from "@/lib/class-names";
import styles from "./pill.module.css";

export type PillTone = "plain" | "flag" | "clear" | "red" | "live";

/** The class for a status pill; `clock` for a session clock (`state` running or stopped), `link` for one that is a link. */
export function pillClass(tone: PillTone = "plain", { clock, state, link }: { clock?: boolean; state?: "on" | "stopped" | ""; link?: boolean } = {}) {
  return cx(styles.pill, tone !== "plain" && styles[tone], clock && styles.clock, state && styles[state], link && styles.link);
}

/** A rounded status label in a session's header: lap, flags, safety car, "Track clear". */
export function Pill({ tone = "plain", children }: { tone?: PillTone; children: React.ReactNode }) {
  return <span className={pillClass(tone)}>{children}</span>;
}
