"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { ChartTooltip, tooltipLeft } from "@/components/molecules/chart/chart-tooltip";
import { TooltipRow } from "@/components/molecules/chart/tooltip-row";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { PaceLap, StintPace } from "@/lib/driver/pace";
import { formatLapTime } from "@/lib/timing/format";
import { compoundColour, compoundName } from "@/lib/driver/tyres";
import { lapTimeTick as tick, PACE_STATUS as STATUS } from "@/lib/driver/words";
import { TeamBar } from "@/components/atoms/team-bar";

const WIDTH = 860;
const HEIGHT = 300;
const LEFT = 64;
const RIGHT = 800;
const TOP = 16;
const BOTTOM = 230;
const BAND = 8;

export type PaceSeries = { driver: number; laps: PaceLap[]; stints: StintPace[] };

/** The last lap either driver has done. */
export const lastLapOf = (series: PaceSeries[]) => Math.max(1, ...series.flatMap((driverSeries) => driverSeries.laps.map((lap) => lap.lap)));

/** Lap times by lap, one line per driver through their clean laps, with their tyres in bands underneath. */
export function LapTimeChart({ series, view }: { series: PaceSeries[]; view: StaticView }) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  const colour = (driver: number) => view.drivers[driver]?.colour ?? "var(--muted)";

  const allLaps = series.flatMap((driverSeries) => driverSeries.laps);
  const lastLap = lastLapOf(series);
  const clean = allLaps.filter((lap) => lap.status === "clean").map((lap) => lap.time);
  // The scale fits the clean laps; slower laps (stops, safety cars) sit at the top edge.
  const lo = clean.length ? Math.min(...clean) : Math.min(...allLaps.map((lap) => lap.time), 90);
  const hi = clean.length ? Math.max(...clean) : lo + 5;
  const step = hi - lo > 6 ? 2 : hi - lo > 3 ? 1 : 0.5;
  const yMin = Math.floor((lo - 0.2) / step) * step;
  const yMax = Math.ceil((hi + 0.2) / step) * step;
  const xForLap = (lap: number) => LEFT + ((lap - 1) / Math.max(1, lastLap - 1)) * (RIGHT - LEFT);
  const yForTime = (time: number) => (time > yMax ? TOP : BOTTOM - ((time - yMin) / (yMax - yMin)) * (BOTTOM - TOP));
  const ticks: number[] = [];
  for (let tick = yMin; tick <= yMax + 1e-9; tick += step) ticks.push(tick);
  const lapTicks = Array.from({ length: lastLap }, (_, index) => index + 1).filter((lap) => lap === 1 || lap % (lastLap > 40 ? 10 : 5) === 0);

  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - box.left) / box.width;
    setHover(Math.max(1, Math.min(lastLap, Math.round(1 + fraction * (lastLap - 1)))));
  };

  return (
    <>
      <ChartFrame label="Lap time chart">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label={`Lap times of ${series.map((driverSeries) => code(driverSeries.driver)).join(" and ")} by lap. The stint table below gives each stint's typical lap and trend.`}>
          <g stroke="#2e3542" strokeWidth={1}>
            {ticks.map((tick) => <line key={tick} x1={LEFT} x2={RIGHT} y1={yForTime(tick)} y2={yForTime(tick)} />)}
          </g>
          <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>
            {ticks.map((tickTime) => <text key={tickTime} x={LEFT - 8} y={yForTime(tickTime) + 4} textAnchor="end">{tick(tickTime)}</text>)}
            {lapTicks.map((lap) => <text key={lap} x={xForLap(lap)} y={HEIGHT - 6} textAnchor="middle">L{lap}</text>)}
          </g>
          {hover !== null && <line x1={xForLap(hover)} x2={xForLap(hover)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
          {series.map((driverSeries, si) => {
            // Lines join consecutive clean laps of one stint; anything else breaks the line.
            const runs: PaceLap[][] = [];
            for (const lap of driverSeries.laps) {
              const prev = runs.at(-1)?.at(-1);
              if (lap.status !== "clean") continue;
              if (prev && prev.lap === lap.lap - 1 && prev.stint === lap.stint) runs.at(-1)!.push(lap);
              else runs.push([lap]);
            }
            const colourOf = colour(driverSeries.driver);
            return (
              <g key={driverSeries.driver}>
                {runs.map((run) =>
                  run.length === 1 ? (
                    <circle key={run[0].lap} cx={xForLap(run[0].lap)} cy={yForTime(run[0].time)} r={4} fill={si ? "var(--panel)" : colourOf} stroke={si ? colourOf : "var(--panel)"} strokeWidth={2} />
                  ) : (
                  <polyline key={run[0].lap} points={run.map((lap) => `${xForLap(lap.lap).toFixed(1)},${yForTime(lap.time).toFixed(1)}`).join(" ")} fill="none" stroke={colourOf} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={si ? "6 4" : undefined} />
                  ),
                )}
                {driverSeries.laps.map((lap) =>
                  lap.time > yMax ? (
                    <path key={lap.lap} d={`M${xForLap(lap.lap)} ${TOP - 4} l4 8 h-8 Z`} fill="none" stroke={colourOf} strokeWidth={1.5} />
                  ) : lap.status !== "clean" || lap.deleted ? (
                    <circle key={lap.lap} cx={xForLap(lap.lap)} cy={yForTime(lap.time)} r={4} fill="var(--panel)" stroke={colourOf} strokeWidth={2} />
                  ) : hover === lap.lap ? (
                    <circle key={lap.lap} cx={xForLap(lap.lap)} cy={yForTime(lap.time)} r={4.5} fill={si ? "var(--panel)" : colourOf} stroke={si ? colourOf : "var(--panel)"} strokeWidth={2} />
                  ) : null,
                )}
                {/* Tyres: a band per driver under the axis, coloured by compound. */}
                {driverSeries.laps.map((lap) => (
                  <rect key={`t${lap.lap}`} x={xForLap(lap.lap) - (RIGHT - LEFT) / Math.max(1, lastLap - 1) / 2 + 0.5} y={BOTTOM + 10 + si * (BAND + 6)} width={Math.max(1, (RIGHT - LEFT) / Math.max(1, lastLap - 1) - 1)} height={BAND} rx={2} fill={compoundColour(lap.compound)} opacity={lap.status === "clean" ? 1 : 0.55} />
                ))}
                <text x={RIGHT + 10} y={BOTTOM + 10 + si * (BAND + 6) + BAND - 1} fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>{code(driverSeries.driver)}</text>
              </g>
            );
          })}
          <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" {...pointer.props(onMove)} />
        </svg>
        {hover !== null && (
          <ChartTooltip left={tooltipLeft(xForLap(hover), WIDTH)} title={<>Lap {hover}</>}>
            {series.map((driverSeries) => {
              const paceLap = driverSeries.laps.find((candidate) => candidate.lap === hover);
              return (
                <div key={driverSeries.driver} style={{ marginTop: 2 }}>
                  <TooltipRow>
                    <TeamBar colour={colour(driverSeries.driver)} height={12} width={3} />
                    <span>{code(driverSeries.driver)}</span>
                    <span className="num" style={{ marginLeft: "auto" }}>{paceLap ? formatLapTime(paceLap.time) : "–"}</span>
                  </TooltipRow>
                  {paceLap && (
                    <div className="note">
                      {compoundName(paceLap.compound)}{paceLap.age !== null ? `, lap ${paceLap.age} on the set` : ""}
                      {STATUS[paceLap.status] ? ` · ${STATUS[paceLap.status]}` : ""}
                      {paceLap.deleted ? " · deleted" : ""}
                    </div>
                  )}
                </div>
              );
            })}
          </ChartTooltip>
        )}
      </ChartFrame>
      <p className="note">
        Hollow dots: laps that don&apos;t show pace (standing start, pit laps, safety car, VSC or red flag, or over 7% off the driver&apos;s best so far) or whose time was deleted. The bands under the chart are each driver&apos;s tyres, lap by lap.
      </p>

    </>
  );
}
