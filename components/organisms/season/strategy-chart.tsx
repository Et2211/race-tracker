import type { StrategyDigest } from "@/lib/season/strategy";
import { compoundColour, compoundName } from "@/lib/driver/tyres";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import styles from "./strategy-chart.module.css";

const WIDTH = 860;
const LEFT = 48;
const RIGHT = 812;
const TOP = 6;
const ROW = 16;
const GAP = 6;

/** One chart a page, so a fixed id for the hatching that marks a used set. */
export const USED_HATCH_ID = "strategy-used-set";

const resultText = (driver: StrategyDigest["drivers"][number]) =>
  driver.finish !== null ? `P${driver.finish}` : driver.status === "did not start" ? "DNS" : driver.status === "disqualified" ? "DSQ" : "DNF";

/**
 * Every driver's race as stints across the laps, coloured by compound: finishing order from the
 * top, non-finishers after. Hatching marks a used set (laps done before the stint, often in
 * qualifying); a red line, tyres fitted under a red flag. Pointing at a stint
 * names it; the table below lists them all.
 */
export function StrategyChart({ strategy, label }: { strategy: StrategyDigest; label: string }) {
  const drivers = strategy.drivers.filter((driver) => driver.stints.length > 0);
  const laps = Math.max(1, strategy.laps, ...drivers.map((driver) => driver.laps ?? 0));
  const height = TOP + drivers.length * (ROW + GAP) + 22;
  const xForLap = (lap: number) => LEFT + (lap / laps) * (RIGHT - LEFT);
  const ticks = Array.from({ length: Math.floor(laps / 10) + 1 }, (_, index) => index * 10).filter((lap) => lap > 0);
  return (
    <ChartFrame label="Tyre strategy chart" canvasClassName={styles.canvas}>
      <svg viewBox={`0 0 ${WIDTH} ${height}`} className="map" role="img" aria-label={`Tyre strategy of every driver in the ${label} race, lap by lap, coloured by compound. The table below lists every stint.`}>
        <defs>
          <pattern id={USED_HATCH_ID} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={2.5} height={6} fill="rgba(11, 14, 20, 0.45)" />
          </pattern>
        </defs>
        <g stroke="#2e3542" strokeWidth={1}>
          {ticks.map((lap) => <line key={lap} x1={xForLap(lap)} x2={xForLap(lap)} y1={TOP} y2={height - 20} />)}
        </g>
        <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>
          {ticks.map((lap) => <text key={lap} x={xForLap(lap)} y={height - 6} textAnchor="middle">L{lap}</text>)}
        </g>
        {drivers.map((driver, row) => {
          const top = TOP + row * (ROW + GAP);
          return (
            <g key={driver.number}>
              <rect x={4} y={top + 2} width={3} height={ROW - 4} rx={1} fill={driver.colour} />
              <text x={12} y={top + ROW - 4} fill="var(--text)" fontFamily="var(--cond)" fontWeight={700} fontSize={13}>{driver.code}</text>
              {driver.stints.map((stint) => (
                <rect key={stint.from} x={xForLap(stint.from - 1) + 1} y={top} width={Math.max(1, xForLap(stint.to) - xForLap(stint.from - 1) - 2)} height={ROW} rx={3} fill={compoundColour(stint.compound)}>
                  <title>{`${driver.code}: ${stint.compound ? compoundName(stint.compound) : "compound not known"}, laps ${stint.from}–${stint.to} (${stint.to - stint.from + 1} laps${stint.ageAtStart ? `, ${stint.ageAtStart} laps old at the start` : ", new"})${stint.redFlag ? ", fitted under the red flag" : ""}`}</title>
                </rect>
              ))}
              {driver.stints.filter((stint) => stint.ageAtStart).map((stint) => (
                <rect key={`used-${stint.from}`} x={xForLap(stint.from - 1) + 1} y={top} width={Math.max(1, xForLap(stint.to) - xForLap(stint.from - 1) - 2)} height={ROW} rx={3} fill={`url(#${USED_HATCH_ID})`} pointerEvents="none" />
              ))}
              {driver.stints.filter((stint) => stint.redFlag).map((stint) => (
                <line key={`red-${stint.from}`} x1={xForLap(stint.from - 1)} x2={xForLap(stint.from - 1)} y1={top - 2} y2={top + ROW + 2} stroke="var(--red)" strokeWidth={2} />
              ))}
              <text x={RIGHT + 8} y={top + ROW - 4} fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>{resultText(driver)}</text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}
