import { cx } from "@/lib/class-names";
import styles from "./chart.module.css";

/**
 * The box a chart is drawn in: it scrolls sideways on a phone rather than shrinking, and holds the
 * chart's tooltip. `label` makes it a named region reachable from the keyboard, for charts that can
 * scroll; `canvasClassName` changes the drawing area (its minimum width, say).
 */
export function ChartFrame({ label, canvasClassName, children }: { label?: string; canvasClassName?: string; children: React.ReactNode }) {
  return (
    <div className={styles.frame} data-chart-frame="" {...(label ? { tabIndex: 0, role: "region", "aria-label": label } : {})}>
      <div className={cx(styles.canvas, canvasClassName)}>{children}</div>
    </div>
  );
}
