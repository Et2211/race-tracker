import { MarkLegend } from "@/components/molecules/mark-legend";
import styles from "./cut-line.module.css";

/**
 * Under a qualifying table: what the dashed line means, in a phase that knocks drivers out (in the
 * drop zone while it runs, eliminated once it's decided), and the purple and green marks.
 */
export function CutLine({ cut }: { cut: "running" | "decided" | null }) {
  return (
    <div className={styles.line}>
      {cut && <span className={styles.cut}><i />{cut === "running" ? "Below the dashed line: in the drop zone, out if the phase ended now" : "Drivers below the dashed line are eliminated"}</span>}
      <MarkLegend />
    </div>
  );
}
