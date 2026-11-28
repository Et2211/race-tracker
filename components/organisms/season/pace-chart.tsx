"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import { lineSegments, roundTicks, typicalGap, type CarPace, type TeamPace, type PacePoint } from "@/lib/season/car-pace";
import styles from "./pace-chart.module.css";
import { RoundResult } from "./round-result";

/** The chart's frame: the small multiples, and the larger one in the dialog. */
export type Frame = { w: number; h: number; left: number; right: number; top: number; bottom: number; font: number; ticks: number; everyRound: boolean };
export const SMALL: Frame = { w: 300, h: 150, left: 36, right: 292, top: 10, bottom: 124, font: 10, ticks: 2, everyRound: false };
export const LARGE: Frame = { w: 960, h: 400, left: 52, right: 944, top: 14, bottom: 360, font: 12, ticks: 4, everyRound: true };

/** One team's line over the others', zero (the fastest car) at the top, with the round under the pointer read out below. */
export function PaceChart({ team, pace, frame }: { team: TeamPace; pace: CarPace; frame: Frame }) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const { rounds, ceiling } = pace;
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
    setHover(Math.max(0, Math.min(roundCount - 1, Math.round(fraction * (roundCount - 1)))));
  };
  const hovered: PacePoint | null = hover === null ? null : { round: rounds[hover], gap: team.gaps[hover], time: team.times[hover] };
  const mark = frame.font / 2.5;

  return (
    <>
      {/* The large chart can scroll sideways on a phone, so its frame is reachable from the keyboard. */}
      <ChartFrame label={frame === LARGE ? `${team.team} chart` : undefined} canvasClassName={frame === LARGE ? styles.large : styles.small}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="map"
          role="img"
          aria-label={`${team.team}: gap to the fastest car in each qualifying of the season, ${typicalGap(team)}${team.fastest ? `, fastest in ${team.fastest}` : ""}. The table below lists every round.`}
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
            {pace.teams.filter((other) => other !== team).flatMap((other) => lineSegments(other.gaps, xForRound, yForGap).map((pts, index) => <polyline key={`${other.team}-${index}`} points={pts} />))}
          </g>
          <g fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
            {lineSegments(team.gaps, xForRound, yForGap).map((pts, index) => (pts.includes(" ") ? <polyline key={index} points={pts} /> : null))}
          </g>
          {/* Lone points (a round between two gaps), and rounds off the scale, marked where they leave it. */}
          {team.gaps.map((gap, index) => {
            if (gap === null) return null;
            const alone = (index === 0 || team.gaps[index - 1] === null) && (index === roundCount - 1 || team.gaps[index + 1] === null);
            if (gap > ceiling) return <path key={index} d={`M${xForRound(index) - mark * 1.6} ${BOTTOM - 1} L${xForRound(index) + mark * 1.6} ${BOTTOM - 1} L${xForRound(index)} ${BOTTOM + mark * 2} Z`} fill="var(--text)" />;
            return alone ? <circle key={index} cx={xForRound(index)} cy={yForGap(gap)} r={mark} fill="var(--text)" /> : null;
          })}
          {hover !== null && (
            <>
              <line x1={xForRound(hover)} x2={xForRound(hover)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />
              {team.gaps[hover] !== null && <circle cx={xForRound(hover)} cy={yForGap(team.gaps[hover]!)} r={4.5} fill="var(--text)" stroke="var(--panel)" strokeWidth={2} />}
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
            <span className="muted">R{hovered.round.round} · {hovered.round.label}</span> <RoundResult point={hovered} />
          </>
        )}
      </p>
    </>
  );
}
