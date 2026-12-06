"use client";

import { memo, useMemo, useState } from "react";
import { panelClass, ledeClass } from "@/components/atoms/panel";
import { TeamBar } from "@/components/atoms/team-bar";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import { ChartTooltip, tooltipLeft } from "@/components/molecules/chart/chart-tooltip";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { PositionSeries } from "@/lib/timing/position-history";
import styles from "./position-chart.module.css";

const WIDTH = 860;
const LEFT = 44;
const RIGHT = 790;
const TOP = 14;
const ROW = 17;
const BOTTOM_MARGIN = 28;

/**
 * How the race order changed, lap by lap: a line for each driver through their place at the end of
 * every lap so far (the grid first), P1 at the top. `totalLaps` is the race distance, which the
 * chart is drawn to the end of, or null while live (it grows with the race). The selected driver's
 * line is drawn bold and the others fade.
 */
export const PositionChart = memo(function PositionChart({ history, view, totalLaps, selected, beforeStart }: { history: PositionSeries[]; view: StaticView; totalLaps: number | null; selected: number | null; beforeStart: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  const colour = (driver: number) => view.drivers[driver]?.colour ?? "var(--muted)";

  const places = Math.max(2, Object.keys(view.drivers).length, ...history.flatMap((entry) => entry.points.map((point) => point.position)));
  const newest = Math.max(1, ...history.flatMap((entry) => entry.points.map((point) => point.lap)));
  const lastLap = Math.max(newest, totalLaps ?? 0, 2);
  const height = TOP + (places - 1) * ROW + BOTTOM_MARGIN;
  const bottom = TOP + (places - 1) * ROW;
  const xForLap = (lap: number) => LEFT + (lap / lastLap) * (RIGHT - LEFT);
  const yForPlace = (place: number) => TOP + (place - 1) * ROW;
  const lapTicks = Array.from({ length: lastLap + 1 }, (_, lap) => lap).filter((lap) => lap === 0 || lap % (lastLap > 40 ? 10 : 5) === 0);
  // A team's second car is drawn dashed, so two cars of one colour can be told apart.
  const dashed = useMemo(() => {
    const seen = new Set<string>();
    const out = new Set<number>();
    for (const entry of history) {
      const teamColour = colour(entry.driver);
      if (seen.has(teamColour)) out.add(entry.driver);
      seen.add(teamColour);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history, view]);

  const atLap = (lap: number) =>
    history
      .map((entry) => ({ driver: entry.driver, position: entry.points.find((point) => point.lap === lap)?.position ?? null }))
      .filter((row): row is { driver: number; position: number } => row.position !== null)
      .sort((first, second) => first.position - second.position);
  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const lap = Math.round(((event.clientX - box.left) / box.width) * lastLap);
    setHover(Math.max(0, Math.min(newest, lap)));
  };

  const shownLaps = Array.from({ length: newest + 1 }, (_, lap) => lap);
  const hovered = hover !== null && hover <= newest ? atLap(hover) : [];
  return (
    <section className={panelClass(styles.panel)} aria-labelledby="position-chart-title">
      <div>
        <h2 id="position-chart-title">Race positions · lap by lap</h2>
        <p className={ledeClass}>Each line is a driver&apos;s place at the end of every lap so far, P1 at the top. A dip is a pit stop or a lost place; a line ends where a driver&apos;s race did. A team&apos;s second car is dashed.</p>
      </div>
      {history.length === 0 ? (
        <p className="note">{beforeStart ? "The chart starts at lights out." : "No race positions yet."}</p>
      ) : (
        <>
          <ChartFrame label="Race positions chart">
            <svg viewBox={`0 0 ${WIDTH} ${height}`} className="map" role="img" aria-label={`Race positions of ${history.length} drivers lap by lap, from the grid to lap ${newest}. The table below lists them.`}>
              <g stroke="#2e3542" strokeWidth={1}>
                {Array.from({ length: places }, (_, index) => <line key={index} x1={LEFT} x2={RIGHT} y1={yForPlace(index + 1)} y2={yForPlace(index + 1)} />)}
              </g>
              <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>
                {Array.from({ length: places }, (_, index) => <text key={index} x={LEFT - 8} y={yForPlace(index + 1) + 4} textAnchor="end">P{index + 1}</text>)}
                {lapTicks.map((lap) => <text key={lap} x={xForLap(lap)} y={height - 8} textAnchor="middle">{lap === 0 ? "Grid" : `L${lap}`}</text>)}
              </g>
              {hover !== null && <line x1={xForLap(hover)} x2={xForLap(hover)} y1={TOP} y2={bottom} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
              {history.map((entry) => {
                const last = entry.points[entry.points.length - 1];
                const faded = selected !== null && selected !== entry.driver;
                const colourOf = colour(entry.driver);
                return (
                  <g key={entry.driver} opacity={faded ? 0.25 : 1}>
                    <polyline
                      points={entry.points.map((point) => `${xForLap(point.lap).toFixed(1)},${yForPlace(point.position).toFixed(1)}`).join(" ")}
                      fill="none"
                      stroke={colourOf}
                      strokeWidth={selected === entry.driver ? 4 : 2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      strokeDasharray={dashed.has(entry.driver) ? "6 4" : undefined}
                    />
                    <text x={xForLap(last.lap) + 7} y={yForPlace(last.position) + 4} fill={colourOf} fontFamily="var(--cond)" fontWeight={700} fontSize={12}>{code(entry.driver)}</text>
                  </g>
                );
              })}
              <rect x={LEFT} y={TOP - ROW / 2} width={RIGHT - LEFT} height={bottom - TOP + ROW} fill="transparent" {...pointer.props(onMove)} />
            </svg>
            {hover !== null && (
              <ChartTooltip left={tooltipLeft(xForLap(hover), WIDTH)} title={<>{hover === 0 ? "Grid" : `End of lap ${hover}`}</>}>
                <div className={styles.order}>
                  {hovered.map((row) => (
                    <span key={row.driver} className={styles.entry} data-selected={selected === row.driver}>
                      <span className={styles.place}>{row.position}</span>
                      <TeamBar colour={colour(row.driver)} height={12} width={3} />
                      {code(row.driver)}
                    </span>
                  ))}
                </div>
              </ChartTooltip>
            )}
          </ChartFrame>
          <ChartTable summary="Race positions as a table" label="Race positions by lap">
            <table className={`timing ${styles.table}`}>
              <caption className="sr-only">Race position at the end of each lap, one column per driver; the grid is lap 0</caption>
              <thead>
                <tr>
                  <th scope="col" className="left">Lap</th>
                  {history.map((entry) => <th key={entry.driver} scope="col">{code(entry.driver)}</th>)}
                </tr>
              </thead>
              <tbody>
                {shownLaps.map((lap) => (
                  <tr key={lap}>
                    <th scope="row" className="left">{lap === 0 ? "Grid" : lap}</th>
                    {history.map((entry) => <td key={entry.driver} className="num">{entry.points.find((point) => point.lap === lap)?.position ?? "–"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </ChartTable>
        </>
      )}
    </section>
  );
});
