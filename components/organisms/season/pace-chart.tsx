"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import { lineSegments, roundTicks, typicalGap, type PacePoint, type PaceRound } from "@/lib/season/car-pace";
import type { PaceSeries } from "@/lib/season/pace-series";
import { nearestLine } from "@/lib/season/round-series";
import { Swatch } from "@/components/atoms/swatch";
import styles from "./pace-chart.module.css";
import { RoundResult } from "./round-result";

/** The chart's frame: the small multiples, and the larger one in the dialog. */
export type Frame = { w: number; h: number; left: number; right: number; top: number; bottom: number; font: number; ticks: number; everyRound: boolean };
export const SMALL: Frame = { w: 300, h: 150, left: 36, right: 292, top: 10, bottom: 124, font: 10, ticks: 2, everyRound: false };
export const LARGE: Frame = { w: 960, h: 400, left: 52, right: 944, top: 14, bottom: 360, font: 12, ticks: 4, everyRound: true };

/** How close (screen pixels) the pointer must be to a grey line to name it. */
const REACH_PX = 8;

/**
 * One line (a team's, or a driver's) over the others', zero (the fastest car) at the top, with the
 * round under the pointer read out below. Pointing at one of the grey lines draws it in its colour
 * and names it.
 */
export function PaceChart({ series: team, others, companion, rounds, ceiling, frame }: { series: PaceSeries; others: PaceSeries[]; /** One of `others` drawn in its colour, dashed (a driver's teammate). */ companion?: PaceSeries; rounds: PaceRound[]; ceiling: number; frame: Frame }) {
  const [hover, setHover] = useState<{ round: number; near: PaceSeries | null } | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const { w: WIDTH, h: HEIGHT, left: LEFT, right: RIGHT, top: TOP, bottom: BOTTOM } = frame;
  const roundCount = rounds.length;
  const xForRound = (roundIndex: number) => (roundCount === 1 ? (LEFT + RIGHT) / 2 : LEFT + (roundIndex / (roundCount - 1)) * (RIGHT - LEFT));
  // Further behind is further down, cut off at the shared ceiling.
  const yForGap = (gap: number) => TOP + (Math.min(gap, ceiling) / ceiling) * (BOTTOM - TOP);
  const ticks = frame.ticks > 2 ? roundTicks(ceiling, frame.ticks) : [0, ceiling / 2, ceiling];
  const tickLabel = (tick: number) => (tick === 0 ? "0" : `${Number(tick.toFixed(2))}%`);
  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - box.left) / box.width;
    const position = Math.max(0, Math.min(roundCount - 1, fraction * (roundCount - 1)));
    // The hit area spans TOP to BOTTOM, so the pointer's height maps straight onto the chart's y.
    const pointerY = TOP + ((event.clientY - box.top) / box.height) * (BOTTOM - TOP);
    const unitsPerPixel = (RIGHT - LEFT) / box.width;
    const onTeam = nearestLine([team], position, pointerY, yForGap, REACH_PX * unitsPerPixel);
    setHover({ round: Math.round(position), near: onTeam ? null : nearestLine(others, position, pointerY, yForGap, REACH_PX * unitsPerPixel) });
  };
  const shown = hover?.near ?? team;
  const hovered: PacePoint | null = hover === null ? null : { round: rounds[hover.round], gap: shown.values[hover.round], time: shown.times[hover.round] };
  const mark = frame.font / 2.5;

  return (
    <>
      {/* The large chart can scroll sideways on a phone, so its frame is reachable from the keyboard. */}
      <ChartFrame label={frame === LARGE ? `${team.label} chart` : undefined} canvasClassName={frame === LARGE ? styles.large : styles.small}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="map"
          role="img"
          aria-label={`${team.label}: gap to the fastest car in each qualifying of the season, ${typicalGap(team)}${team.fastest ? `, fastest in ${team.fastest}` : ""}. The table below lists every round.`}
        >
          <g stroke="#2e3542" strokeWidth={1}>
            {ticks.map((tick) => <line key={tick} x1={LEFT} x2={RIGHT} y1={yForGap(tick)} y2={yForGap(tick)} />)}
          </g>
          <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={frame.font}>
            {ticks.map((tick) => <text key={tick} x={LEFT - 6} y={yForGap(tick) + frame.font * 0.35} textAnchor="end">{tickLabel(tick)}</text>)}
            {frame.everyRound
              ? rounds.map((round, index) => <text key={round.round} x={xForRound(index)} y={HEIGHT - 16} textAnchor="middle">R{round.round}</text>)
              : (
                <>
                  {roundCount > 1 && <text x={xForRound(0)} y={HEIGHT - 10} textAnchor="start">R{rounds[0].round}</text>}
                  <text x={xForRound(roundCount - 1)} y={HEIGHT - 10} textAnchor="end">R{rounds[roundCount - 1].round}</text>
                </>
              )}
          </g>
          {/* Every other team, for context. */}
          <g fill="none" stroke="#3b4252" strokeWidth={1} strokeLinejoin="round">
            {others.flatMap((other) => lineSegments(other.values, xForRound, yForGap).map((pts, index) => <polyline key={`${other.id}-${index}`} points={pts} />))}
          </g>
          {companion && (
            <g fill="none" stroke={companion.colour} strokeWidth={1.5} strokeDasharray="6 4" strokeLinejoin="round">
              {lineSegments(companion.values, xForRound, yForGap).map((pts, index) => (pts.includes(" ") ? <polyline key={index} points={pts} /> : null))}
            </g>
          )}
          <g fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
            {lineSegments(team.values, xForRound, yForGap).map((pts, index) => (pts.includes(" ") ? <polyline key={index} points={pts} /> : null))}
          </g>
          {/* Lone points (a round between two gaps), and rounds off the scale, marked where they leave it. */}
          {team.values.map((gap, index) => {
            if (gap === null) return null;
            const alone = (index === 0 || team.values[index - 1] === null) && (index === roundCount - 1 || team.values[index + 1] === null);
            if (gap > ceiling) return <path key={index} d={`M${xForRound(index) - mark * 1.6} ${BOTTOM - 1} L${xForRound(index) + mark * 1.6} ${BOTTOM - 1} L${xForRound(index)} ${BOTTOM + mark * 2} Z`} fill="var(--text)" />;
            return alone ? <circle key={index} cx={xForRound(index)} cy={yForGap(gap)} r={mark} fill="var(--text)" /> : null;
          })}
          {/* The grey line pointed at, in its colour over the rest. */}
          {hover?.near && (
            <g fill="none" stroke={hover.near.colour} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
              {lineSegments(hover.near.values, xForRound, yForGap).map((pts, index) => (pts.includes(" ") ? <polyline key={index} points={pts} /> : <circle key={index} cx={pts.split(",")[0]} cy={pts.split(",")[1]} r={mark} fill={hover.near!.colour} />))}
            </g>
          )}
          {hover !== null && (
            <>
              <line x1={xForRound(hover.round)} x2={xForRound(hover.round)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />
              {shown.values[hover.round] !== null && <circle cx={xForRound(hover.round)} cy={yForGap(shown.values[hover.round]!)} r={4.5} fill={hover.near ? hover.near.colour : "var(--text)"} stroke="var(--panel)" strokeWidth={2} />}
            </>
          )}
          <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" {...pointer.props(onMove)} />
        </svg>
      </ChartFrame>
      {/* The round under the pointer, read out below the chart rather than over it, so nothing covers the line. */}
      <p className={styles.readout} role="status">
        {hovered === null ? (
          <span className="muted">Point at a round for its time</span>
        ) : (
          <>
            <span className="muted">R{hovered.round.round} · {hovered.round.label}</span>{" "}
            {hover?.near ? (
              <>
                <span className={styles.near}>
                  <Swatch colour={hover.near.colour} />
                  <strong>{hover.near.label}</strong>
                </span>{" "}
              </>
            ) : null}
            <RoundResult point={hovered} />
          </>
        )}
      </p>
    </>
  );
}
