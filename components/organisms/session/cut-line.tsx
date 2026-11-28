import { MarkLegend } from "@/components/molecules/mark-legend";
import styles from "./cut-line.module.css";

/** Under a qualifying table: what the dashed line means (in a phase with eliminations), and the purple and green marks. */
export function CutLine({ eliminated }: { eliminated: boolean }) {
  return (
    <div className={styles.line}>
      {eliminated && <span className={styles.cut}><i />Drivers below the dashed line are eliminated</span>}
      <MarkLegend />
    </div>
  );
}
