import { cx } from "@/lib/class-names";
import styles from "./live-dot.module.css";

/** The round "live" dot: red when live, yellow when the feed is behind, grey when it is off. */
export function LiveDot({ tone = "live" }: { tone?: "live" | "warn" | "off" }) {
  return <span className={cx(styles.dot, tone !== "live" && styles[tone])} />;
}
