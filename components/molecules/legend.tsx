/** A chart's key, beside or above it; hidden from screen readers, as each chart says the same in words. */
export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="legend" aria-hidden="true">{children}</div>;
}

/** One series in a legend: a short stroke in its colour (dashed for a second series), then its name. */
export function LegendLine({ colour, dashed = false, height = 10, strokeWidth = 2, children }: { colour: string; dashed?: boolean; height?: number; strokeWidth?: number; children: React.ReactNode }) {
  return (
    <span>
      <svg width="22" height={height}><line x1="1" y1={height / 2} x2="21" y2={height / 2} stroke={colour} strokeWidth={strokeWidth} strokeDasharray={dashed ? "5 3" : undefined} /></svg>
      {children}
    </span>
  );
}

/** One shaded band in a legend. */
export function LegendBand({ fill, opacity, children }: { fill: string; opacity: number; children: React.ReactNode }) {
  return (
    <span>
      <svg width="14" height="10"><rect width="14" height="10" fill={fill} opacity={opacity} /></svg>
      {children}
    </span>
  );
}
