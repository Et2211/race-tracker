import styles from "./chart.module.css";
import { TooltipTitle } from "./tooltip-title";

/** Where a tooltip sits across the chart, as a %: over the point, but never closer than `edge` % to either side. */
export const tooltipLeft = (pointX: number, width: number, edge = 16) => Math.min(100 - edge, Math.max(edge, (pointX / width) * 100));

/** The box that reads out the point under the pointer: a title, then the chart's own rows. */
export function ChartTooltip({ left, title, children }: { left: number; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={styles.tooltip} style={{ left: `${left}%` }} role="status" data-chart-tooltip="">
      <TooltipTitle>{title}</TooltipTitle>
      {children}
    </div>
  );
}
