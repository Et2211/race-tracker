"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { ChartTooltip, tooltipLeft } from "@/components/molecules/chart/chart-tooltip";
import { TooltipRow } from "@/components/molecules/chart/tooltip-row";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import { TeamBar } from "@/components/atoms/team-bar";
import { lineSegments } from "@/lib/season/car-pace";
import { endLabels, nearestLine, type RoundSeries } from "@/lib/season/round-series";
import { scaleFraction, type RoundScale } from "@/lib/season/round-scale";
import styles from "./round-compare-chart.module.css";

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

/**
 * The chosen lines together, each in its colour (a teammate's dashed) and named at its end, over
 * the rest in grey, on any scale (a gap, a place, a running total). Pointing at a round lists the
 * chosen ones' values there, top of the chart first; pointing at a grey line also names it.
 */
export function RoundCompareChart({ chosen, others, rounds, scale, label }: { chosen: RoundSeries[]; others: RoundSeries[]; rounds: { round: number; label: string }[]; scale: RoundScale; label: string }) {
  const [hover, setHover] = useState<{ round: number; near: RoundSeries | null } | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const roundCount = rounds.length;
  const xForRound = (roundIndex: number) => (roundCount === 1 ? (LEFT + RIGHT) / 2 : LEFT + (roundIndex / (roundCount - 1)) * (RIGHT - LEFT));
  const yForValue = (value: number) => TOP + scaleFraction(scale, value) * (BOTTOM - TOP);
  const offScale = (value: number) => scale.clampBottom === true && scaleFraction({ ...scale, clampBottom: false }, value) > 1;
  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const position = Math.max(0, Math.min(roundCount - 1, ((event.clientX - box.left) / box.width) * (roundCount - 1)));
    const pointerY = TOP + ((event.clientY - box.top) / box.height) * (BOTTOM - TOP);
    const reach = REACH_PX * ((RIGHT - LEFT) / box.width);
    setHover({ round: Math.round(position), near: nearestLine(chosen, position, pointerY, yForValue, reach) ? null : nearestLine(others, position, pointerY, yForValue, reach) });
  };
  const drawn = hover?.near ? [...chosen, hover.near] : chosen;
  // End labels 15 apart, closer (and smaller) when there are too many to fit between the top and bottom.
  const labelSpacing = Math.min(15, (BOTTOM - TOP) / Math.max(1, drawn.length - 1));
  const placeOf = (line: RoundSeries, roundIndex: number) => (line.values[roundIndex] === null ? Infinity : scaleFraction(scale, line.values[roundIndex]!));
  const listed = hover === null ? [] : [...drawn].sort((first, second) => placeOf(first, hover.round) - placeOf(second, hover.round));

  return (
    <ChartFrame label={`${label} chart`} canvasClassName={styles.canvas}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label={`${label}: ${scale.measure}, round by round, for ${chosen.map((line) => line.label).join(", ") || "none chosen"}. The table below has the figures.`}>
        <g stroke="#2e3542" strokeWidth={1}>
          {scale.ticks.map((tick) => <line key={tick} x1={LEFT} x2={RIGHT} y1={yForValue(tick)} y2={yForValue(tick)} />)}
        </g>
        {scale.zeroLine && <line x1={LEFT} x2={RIGHT} y1={yForValue(0)} y2={yForValue(0)} stroke="var(--muted)" strokeWidth={1} />}
        <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={12}>
          {scale.ticks.map((tick) => <text key={tick} x={LEFT - 6} y={yForValue(tick) + 4} textAnchor="end">{scale.tickText(tick)}</text>)}
          {rounds.map((round, index) => <text key={round.round} x={xForRound(index)} y={HEIGHT - 16} textAnchor="middle">R{round.round}</text>)}
        </g>
        <g fill="none" stroke="#3b4252" strokeWidth={1} strokeLinejoin="round">
          {others.flatMap((other) => lineSegments(other.values, xForRound, yForValue).map((pts, index) => <polyline key={`${other.id}-${index}`} points={pts} />))}
        </g>
        {hover !== null && <line x1={xForRound(hover.round)} x2={xForRound(hover.round)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
        {drawn.map((line) => (
          <g key={line.id} fill="none" stroke={line.colour} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={line.dashed ? "7 4" : undefined}>
            {lineSegments(line.values, xForRound, yForValue).map((pts, index) => (pts.includes(" ") ? <polyline key={index} points={pts} /> : <circle key={index} cx={pts.split(",")[0]} cy={pts.split(",")[1]} r={4} fill={line.colour} stroke="none" />))}
            {/* Rounds off the scale, marked where they leave it. */}
            {line.values.map((value, index) => (value !== null && offScale(value) ? <path key={`off-${index}`} d={`M${xForRound(index) - 6} ${BOTTOM - 1} L${xForRound(index) + 6} ${BOTTOM - 1} L${xForRound(index)} ${BOTTOM + 8} Z`} fill={line.colour} stroke="none" /> : null))}
            {hover !== null && line.values[hover.round] !== null && <circle cx={xForRound(hover.round)} cy={yForValue(line.values[hover.round]!)} r={4.5} fill={line.colour} stroke="var(--panel)" strokeWidth={2} strokeDasharray="none" />}
          </g>
        ))}
        <g fontFamily="var(--cond)" fontWeight={700} fontSize={Math.min(14, labelSpacing - 1)} fill="var(--text)">
          {endLabels(drawn, yForValue, BOTTOM, labelSpacing).map(({ line, y: labelY }) => (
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
                <span className="num" style={{ marginLeft: "auto", paddingLeft: 12 }}>{scale.valueText(line.values[hover.round])}</span>
              </TooltipRow>
            ))}
          </div>
        </ChartTooltip>
      )}
    </ChartFrame>
  );
}
