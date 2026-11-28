/** One shaded band in a legend. */
export function LegendBand({ fill, opacity, children }: { fill: string; opacity: number; children: React.ReactNode }) {
  return (
    <span>
      <svg width="14" height="10"><rect width="14" height="10" fill={fill} opacity={opacity} /></svg>
      {children}
    </span>
  );
}
