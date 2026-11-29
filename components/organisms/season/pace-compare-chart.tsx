"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { ChartTooltip, tooltipLeft } from "@/components/molecules/chart/chart-tooltip";
import { TooltipRow } from "@/components/molecules/chart/tooltip-row";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import { TeamBar } from "@/components/atoms/team-bar";
import { gapPct, lineSegments, roundTicks, type PaceRound } from "@/lib/season/car-pace";
import { endLabels, nearestLine, type PaceSeries } from "@/lib/season/pace-series";
import styles from "./pace-compare-chart.module.css";

const WIDTH = 960;
const HEIGHT = 400;
const LEFT = 52;
const RIGHT = 820;
const TOP = 14;
const BOTTOM = 360;
/** How close (screen pixels) the pointer must be to a grey line to name it. */
const REACH_PX = 8;
/** More rows than this go in two columns. */
const LONG_LIST = 11;

const gapText = (gap: number | null) => (gap === null ? "no time" : gap === 0 ? "fastest" : gapPct(gap));

/**
 * The chosen lines together, each in its colour (a teammate's dashed) and named at its end, over
 * the rest in grey. Pointing at a round lists the chosen ones' gaps there; pointing at a grey line
 * also names it.
 */
export function PaceCompareChart({ chosen, others, rounds, ceiling, label }: { chosen: PaceSeries[]; others: PaceSeries[]; rounds: PaceRound[]; ceiling: number; label: string }) {
  const [hover, setHover] = useState<{ round: number; near: PaceSeries | null } | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const roundCount = rounds.length;
  const xForRound = (roundIndex: number) => (roundCount === 1 ? (LEFT + RIGHT) / 2 : LEFT + (roundIndex / (roundCount - 1)) * (RIGHT - LEFT));
  const yForGap = (gap: number) => TOP + (Math.min(gap, ceiling) / ceiling) * (BOTTOM - TOP);
  const ticks = roundTicks(ceiling, 4);
  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const position = Math.max(0, Math.min(roundCount - 1, ((event.clientX - box.left) / box.width) * (roundCount - 1)));
    const pointerY = TOP + ((event.clientY - box.top) / box.height) * (BOTTOM - TOP);
    const reach = REACH_PX * ((RIGHT - LEFT) / box.width);
    setHover({ round: Math.round(position), near: nearestLine(chosen, position, pointerY, yForGap, reach) ? null : nearestLine(others, position, pointerY, yForGap, reach) });
  };
  const drawn = hover?.near ? [...chosen, hover.near] : chosen;
  // End labels 15 apart, closer (and smaller) when there are too many to fit between the top and bottom.
  const labelSpacing = Math.min(15, (BOTTOM - TOP) / Math.max(1, drawn.length - 1));
  const listed = hover === null ? [] : [...drawn].sort((first, second) => (first.gaps[hover.round] ?? Infinity) - (second.gaps[hover.round] ?? Infinity));

  return (
    <ChartFrame label={`${label} chart`} canvasClassName={styles.canvas}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label={`${label}: gap to the fastest car in each qualifying, for ${chosen.map((line) => line.label).join(", ") || "none chosen"}. The table below lists every round.`}>
        <g stroke="#2e3542" strokeWidth={1}>
          {ticks.map((tick) => <line key={tick} x1={LEFT} x2={RIGHT} y1={yForGap(tick)} y2={yForGap(tick)} />)}
        </g>
        <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={12}>
          {ticks.map((tick) => <text key={tick} x={LEFT - 6} y={yForGap(tick) + 4} textAnchor="end">{tick === 0 ? "0" : `${Number(tick.toFixed(2))}%`}</text>)}
          {rounds.map((round, index) => <text key={round.round} x={xForRound(index)} y={HEIGHT - 16} textAnchor="middle">R{round.round}</text>)}
        </g>
        <g fill="none" stroke="#3b4252" strokeWidth={1} strokeLinejoin="round">
          {others.flatMap((other) => lineSegments(other.gaps, xForRound, yForGap).map((pts, index) => <polyline key={`${other.id}-${index}`} points={pts} />))}
        </g>
        {hover !== null && <line x1={xForRound(hover.round)} x2={xForRound(hover.round)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
        {drawn.map((line) => (
          <g key={line.id} fill="none" stroke={line.colour} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={line.dashed ? "7 4" : undefined}>
            {lineSegments(line.gaps, xForRound, yForGap).map((pts, index) => (pts.includes(" ") ? <polyline key={index} points={pts} /> : <circle key={index} cx={pts.split(",")[0]} cy={pts.split(",")[1]} r={4} fill={line.colour} stroke="none" />))}
            {/* Rounds off the scale, marked where they leave it. */}
            {line.gaps.map((gap, index) => (gap !== null && gap > ceiling ? <path key={`off-${index}`} d={`M${xForRound(index) - 6} ${BOTTOM - 1} L${xForRound(index) + 6} ${BOTTOM - 1} L${xForRound(index)} ${BOTTOM + 8} Z`} fill={line.colour} stroke="none" /> : null))}
            {hover !== null && line.gaps[hover.round] !== null && <circle cx={xForRound(hover.round)} cy={yForGap(line.gaps[hover.round]!)} r={4.5} fill={line.colour} stroke="var(--panel)" strokeWidth={2} strokeDasharray="none" />}
          </g>
        ))}
        <g fontFamily="var(--cond)" fontWeight={700} fontSize={Math.min(14, labelSpacing - 1)} fill="var(--text)">
          {endLabels(drawn, yForGap, BOTTOM, labelSpacing).map(({ line, y: labelY }) => (
            <text key={line.id} x={RIGHT + 10} y={labelY + 5}>{line.short ?? line.label}</text>
          ))}
        </g>
        <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" {...pointer.props(onMove)} />
      </svg>
      {hover !== null && listed.length > 0 && (
        <ChartTooltip left={tooltipLeft(xForRound(hover.round), WIDTH, 14)} title={<>R{rounds[hover.round].round} · {rounds[hover.round].label}</>}>
          {/* A long list (many chosen) in two columns, so it stays within the chart. */}
          <div className={listed.length > LONG_LIST ? styles.columns : undefined}>
            {listed.map((line) => (
              <TooltipRow key={line.id}>
                <TeamBar colour={line.colour} height={12} width={3} />
                <span>{line.short ?? line.label}</span>
                <span className="num" style={{ marginLeft: "auto", paddingLeft: 12 }}>{gapText(line.gaps[hover.round])}</span>
              </TooltipRow>
            ))}
          </div>
        </ChartTooltip>
      )}
    </ChartFrame>
  );
}
