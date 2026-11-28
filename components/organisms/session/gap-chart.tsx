import { memo } from "react";
import type { Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import styles from "./gap-chart.module.css";

const WIDTH = 430;
const HEIGHT = 176;
const LEFT = 30;
const RIGHT = 380;
const TOP = 20;
const BOTTOM = 150;

/** The leaders' gaps to the race leader over the last laps, one line per car. */
export const GapChart = memo(function GapChart({ view, trend, snapshot }: { view: StaticView; trend: NonNullable<Snapshot["trend"]>; snapshot: Snapshot }) {
  const { fromLap, toLap, series } = trend;
  const leader = snapshot.leader !== null ? view.drivers[snapshot.leader]?.code : null;
  const drawn = series.filter((driverSeries) => driverSeries.points.length > 0);
  if (toLap <= fromLap || drawn.length === 0) {
    return <p className="note">Not enough completed laps yet to draw a gap trend.</p>;
  }
  const max = Math.max(...drawn.flatMap((driverSeries) => driverSeries.points.map((point) => point.gap)));
  const step = max > 30 ? 10 : max > 12 ? 5 : 3;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const xForLap = (lap: number) => LEFT + ((lap - fromLap) / (toLap - fromLap)) * (RIGHT - LEFT);
  const yForGap = (gap: number) => BOTTOM - (gap / top) * (BOTTOM - TOP);
  const ticks = Array.from({ length: top / step + 1 }, (_, index) => index * step);
  const mid = Math.round((fromLap + toLap) / 2);
  const names = drawn.map((driverSeries) => view.drivers[driverSeries.driver]?.code ?? `#${driverSeries.driver}`);

  return (
    <div className={`inset ${styles.box}`}>
      <div className={`split ${styles.head}`}>
        <div className="hd">Gap to leader · laps {fromLap}–{toLap}</div>
        <div className={`muted ${styles.unit}`}>Seconds behind {leader ?? "the leader"}</div>
      </div>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Line chart of the gap to the race leader over laps ${fromLap} to ${toLap} for ${names.join(", ")}`} className="map">
        <g stroke="#2e3542" strokeWidth={1}>
          {ticks.map((tick) => <line key={tick} x1={LEFT} y1={yForGap(tick)} x2={RIGHT} y2={yForGap(tick)} />)}
        </g>
        <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>
          {ticks.map((tick) => <text key={tick} x={2} y={yForGap(tick) + 4}>{tick === 0 ? "0s" : `+${tick}`}</text>)}
          {[fromLap, mid, toLap].filter((lap, index, laps) => laps.indexOf(lap) === index).map((lap) => (
            <text key={lap} x={xForLap(lap)} y={170} textAnchor="middle">L{lap}</text>
          ))}
        </g>
        {drawn.map((driverSeries) => {
          const colour = view.drivers[driverSeries.driver]?.colour ?? "var(--muted)";
          const last = driverSeries.points[driverSeries.points.length - 1];
          return (
            <g key={driverSeries.driver}>
              <polyline points={driverSeries.points.map((point) => `${xForLap(point.lap).toFixed(1)},${yForGap(point.gap).toFixed(1)}`).join(" ")} fill="none" stroke={colour} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
              <text x={xForLap(last.lap) + 7} y={yForGap(last.gap) + 5} fill={colour} fontFamily="var(--cond)" fontWeight={700} fontSize={15}>{view.drivers[driverSeries.driver]?.code}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
});
