"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import { ChartTooltip, tooltipLeft } from "@/components/molecules/chart/chart-tooltip";
import { TooltipRow } from "@/components/molecules/chart/tooltip-row";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { GapLap } from "@/lib/driver/gaps";
import { TeamBar } from "@/components/atoms/team-bar";
import { Legend } from "@/components/molecules/legend";
import { LegendBand } from "@/components/molecules/legend-band";
import { LegendLine } from "@/components/molecules/legend-line";
import { TabBody } from "./tab-layout";

const WIDTH = 860;
const HEIGHT = 300;
const LEFT = 56;
const RIGHT = 820;
const TOP = 28;
const BOTTOM = 262;
/** Gaps beyond this are "clear air" and sit at the edge of the chart. */
const CAP = 10;
/** Checked with the data-viz palette validator against the panel colour (#161a21): both pass every check. */
const AHEAD = "#3987e5";
const BEHIND = "#d95926";

export type GapEvent = { lap: number; kind: "pit" | "gained" | "lost"; other: number | null };

/** The gaps at the line to the cars directly ahead and behind, lap by lap, with stops and passes marked. */
export function GapsTab({ gaps, events, neutralLaps, view, aid }: { gaps: GapLap[]; events: GapEvent[]; neutralLaps: Set<number>; view: StaticView; aid: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  if (gaps.length < 2) return <p className="note">Gaps appear once the driver has completed a couple of laps.</p>;

  const first = gaps[0].lap;
  const last = gaps.at(-1)!.lap;
  const xForLap = (lap: number) => LEFT + ((lap - first) / Math.max(1, last - first)) * (RIGHT - LEFT);
  const mid = (TOP + BOTTOM) / 2;
  // Ahead plots up from the middle, behind plots down: the driver is the line in the middle.
  const yForGap = (gap: number, side: 1 | -1) => mid - side * (Math.min(gap, CAP) / CAP) * (mid - TOP);
  const ticks = [-10, -5, -1, 0, 1, 5, 10];
  const lapStep = last - first > 40 ? 10 : 5;
  const lapTicks = gaps.map((gapLap) => gapLap.lap).filter((lap) => lap === first || lap % lapStep === 0);
  const slot = (RIGHT - LEFT) / Math.max(1, last - first);
  const byLap = new Map(gaps.map((gapLap) => [gapLap.lap, gapLap]));
  const hovered = hover !== null ? byLap.get(hover) : undefined;

  const line = (side: 1 | -1) => {
    const pts = gaps.map((gapLap) => {
      const car = side === 1 ? gapLap.ahead : gapLap.behind;
      return car ? `${xForLap(gapLap.lap).toFixed(1)},${yForGap(car.gap, side).toFixed(1)}` : null;
    });
    // Break the line where there is no car on that side.
    const runs: string[][] = [[]];
    for (const point of pts) {
      if (point) runs.at(-1)!.push(point);
      else if (runs.at(-1)!.length) runs.push([]);
    }
    return runs.filter((run) => run.length > 1);
  };

  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - box.left) / box.width;
    const lap = Math.round(first + fraction * (last - first));
    setHover(byLap.has(lap) ? lap : null);
  };

  return (
    <TabBody>
      <Legend>
        <LegendLine colour={AHEAD}>Car ahead</LegendLine>
        <LegendLine colour={BEHIND} dashed>Car behind</LegendLine>
        <LegendBand fill="var(--text)" opacity={0.08}>Within a second ({aid} range)</LegendBand>
        <LegendBand fill="var(--yellow)" opacity={0.12}>Safety car, VSC or red flag</LegendBand>
      </Legend>

      <ChartFrame label="Gap chart">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label={`Gaps at the line to the cars directly ahead and behind, lap by lap, from lap ${first} to ${last}. The table below lists them.`}>
          {gaps.filter((gapLap) => neutralLaps.has(gapLap.lap)).map((gapLap) => (
            <rect key={`n${gapLap.lap}`} x={xForLap(gapLap.lap) - slot / 2} y={TOP} width={slot} height={BOTTOM - TOP} fill="var(--yellow)" opacity={0.12} />
          ))}
          <rect x={LEFT} y={yForGap(1, 1)} width={RIGHT - LEFT} height={yForGap(1, -1) - yForGap(1, 1)} fill="var(--text)" opacity={0.08} />
          <g stroke="#2e3542" strokeWidth={1}>
            {ticks.map((tick) => <line key={tick} x1={LEFT} x2={RIGHT} y1={yForGap(Math.abs(tick), tick >= 0 ? 1 : -1)} y2={yForGap(Math.abs(tick), tick >= 0 ? 1 : -1)} />)}
          </g>
          <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>
            {ticks.filter((tick) => tick !== 0).map((tick) => <text key={tick} x={LEFT - 8} y={yForGap(Math.abs(tick), tick > 0 ? 1 : -1) + 4} textAnchor="end">{`${Math.abs(tick)}${Math.abs(tick) === CAP ? "+" : ""} s`}</text>)}
            {lapTicks.map((lap) => <text key={lap} x={xForLap(lap)} y={HEIGHT - 4} textAnchor="middle">L{lap}</text>)}
            <text x={LEFT} y={TOP - 12}>↑ to the car ahead</text>
            <text x={LEFT} y={BOTTOM + 16}>↓ to the car behind</text>
          </g>
          {hover !== null && <line x1={xForLap(hover)} x2={xForLap(hover)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
          {line(1).map((run, index) => <polyline key={`a${index}`} points={run.join(" ")} fill="none" stroke={AHEAD} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
          {line(-1).map((run, index) => <polyline key={`b${index}`} points={run.join(" ")} fill="none" stroke={BEHIND} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 4" />)}
          <line x1={LEFT} x2={RIGHT} y1={mid} y2={mid} stroke="var(--text)" strokeWidth={1.5} />
          {/* Pit stops and passes on track, on the driver's line. */}
          {events.map((event, index) =>
            event.lap < first || event.lap > last ? null : event.kind === "pit" ? (
              <g key={index}>
                <rect x={xForLap(event.lap) - 13} y={mid - 8} width={26} height={16} rx={3} fill="var(--inset)" stroke="var(--border-strong)" />
                <text x={xForLap(event.lap)} y={mid + 4} textAnchor="middle" fontFamily="var(--mono)" fontSize={10} fill="var(--text)">PIT</text>
              </g>
            ) : (
              <path key={index} d={event.kind === "gained" ? `M${xForLap(event.lap)} ${mid - 9} l5 8 h-10 Z` : `M${xForLap(event.lap)} ${mid + 9} l5 -8 h-10 Z`} fill="var(--text)" stroke="var(--panel)" strokeWidth={1.5} />
            ),
          )}
          {hovered?.ahead && <circle cx={xForLap(hovered.lap)} cy={yForGap(hovered.ahead.gap, 1)} r={4.5} fill={AHEAD} stroke="var(--panel)" strokeWidth={2} />}
          {hovered?.behind && <circle cx={xForLap(hovered.lap)} cy={yForGap(hovered.behind.gap, -1)} r={4.5} fill="var(--panel)" stroke={BEHIND} strokeWidth={2} />}
          <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" {...pointer.props(onMove)} />
        </svg>
        {hovered && (
          <ChartTooltip left={tooltipLeft(xForLap(hovered.lap), WIDTH)} title={<>Lap {hovered.lap} · P{hovered.position}</>}>
            <TooltipRow><TeamBar colour={AHEAD} height={12} width={3} />Ahead<span className="num" style={{ marginLeft: "auto" }}>{hovered.ahead ? `${code(hovered.ahead.driver)} ${hovered.ahead.gap.toFixed(1)} s` : "–"}</span></TooltipRow>
            <TooltipRow><TeamBar colour={BEHIND} height={12} width={3} />Behind<span className="num" style={{ marginLeft: "auto" }}>{hovered.behind ? `${code(hovered.behind.driver)} ${hovered.behind.gap.toFixed(1)} s` : "–"}</span></TooltipRow>
            <div className="note">{hovered.toLeader === 0 ? "Leading" : `${hovered.toLeader.toFixed(1)} s to the leader`}</div>
            {events.filter((event) => event.lap === hovered.lap).map((event, index) => (
              <div key={index} className="note">{event.kind === "pit" ? "Pit stop" : event.kind === "gained" ? `Passed ${event.other !== null ? code(event.other) : "a car"}` : `Passed by ${event.other !== null ? code(event.other) : "a car"}`}</div>
            ))}
          </ChartTooltip>
        )}
      </ChartFrame>
      <p className="note">
        Gaps at the line: how long before the driver the car directly ahead on the same lap crossed it, and how long after the car directly behind did. Taken from OpenF1&apos;s lap start times, which are good to about a tenth of a second. Gaps over {CAP} s sit at the edge. Triangles on the line are passes on track (up: gained a place, down: lost one); places changed around pit stops are in the summary.
      </p>

      <ChartTable summary="Gaps as a table" label="Gaps lap by lap">
        <table className="timing">
          <thead>
            <tr>
              <th scope="col" className="left">Lap</th>
              <th scope="col">Place</th>
              <th scope="col">Car ahead</th>
              <th scope="col">Car behind</th>
              <th scope="col">To leader</th>
            </tr>
          </thead>
          <tbody>
            {gaps.map((gapLap) => (
              <tr key={gapLap.lap}>
                <th scope="row" className="left">{gapLap.lap}{neutralLaps.has(gapLap.lap) ? " (neutralised)" : ""}</th>
                <td className="num">P{gapLap.position}</td>
                <td className="num">{gapLap.ahead ? `${code(gapLap.ahead.driver)} ${gapLap.ahead.gap.toFixed(1)} s` : "–"}</td>
                <td className="num">{gapLap.behind ? `${code(gapLap.behind.driver)} ${gapLap.behind.gap.toFixed(1)} s` : "–"}</td>
                <td className="num">{gapLap.toLeader === 0 ? "–" : `${gapLap.toLeader.toFixed(1)} s`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ChartTable>
    </TabBody>
  );
}
