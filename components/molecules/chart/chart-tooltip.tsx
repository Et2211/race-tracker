import { Eyebrow } from "@/components/atoms/eyebrow";
import styles from "./chart.module.css";

/** Where a tooltip sits across the chart, as a %: over the point, but never closer than `edge` % to either side. */
export const tooltipLeft = (x: number, width: number, edge = 16) => Math.min(100 - edge, Math.max(edge, (x / width) * 100));

/** The box that reads out the point under the pointer: a title, then the chart's own rows. */
export function ChartTooltip({ left, title, children }: { left: number; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={styles.tooltip} style={{ left: `${left}%` }} role="status" data-chart-tooltip="">
      <TooltipTitle>{title}</TooltipTitle>
      {children}
    </div>
  );
}

function TooltipTitle({ children }: { children: React.ReactNode }) {
  return <div style={{ marginBottom: 4 }}><Eyebrow>{children}</Eyebrow></div>;
}

/** One line of a tooltip: a colour mark, a name and a value. */
export function TooltipRow({ style, children }: { style?: React.CSSProperties; children: React.ReactNode }) {
  return <div className={styles.row} style={style}>{children}</div>;
}
