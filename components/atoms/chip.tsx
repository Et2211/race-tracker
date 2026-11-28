import { cx } from "@/lib/class-names";
import styles from "./chip.module.css";

export type ChipTone = "plain" | "medium" | "high" | "penalty" | "investigation" | "deleted" | "noAction";

/** A small boxed uppercase label: confidence, incident counts, the kind of a stewards' decision. */
export function Chip({ tone = "plain", children }: { tone?: ChipTone; children: React.ReactNode }) {
  return <span className={cx(styles.chip, tone !== "plain" && styles[tone])}>{children}</span>;
}
