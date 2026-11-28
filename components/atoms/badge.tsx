import { cx } from "@/lib/class-names";
import styles from "./badge.module.css";

/** The flag label at the top of an alert: yellow ("DOUBLE YELLOW"), red ("RED FLAG"), or the green all-clear outline. */
export function Badge({ tone = "yellow", children }: { tone?: "yellow" | "red" | "outline"; children: React.ReactNode }) {
  return <span className={cx(styles.badge, tone !== "yellow" && styles[tone])}>{children}</span>;
}
