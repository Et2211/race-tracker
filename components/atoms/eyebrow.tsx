import { cx } from "@/lib/class-names";
import styles from "./eyebrow.module.css";

/** The small uppercase label above a heading; red for the site name and season labels. */
export function Eyebrow({ tone = "muted", children }: { tone?: "muted" | "red"; children: React.ReactNode }) {
  return <div className={cx(styles.eyebrow, tone === "red" && styles.red)}>{children}</div>;
}
