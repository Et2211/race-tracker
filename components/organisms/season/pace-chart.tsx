"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import { gapPct, lapTime, lineSegments, roundTicks, typicalGap, type CarPace, type PaceRound, type TeamPace } from "@/lib/season/car-pace";
import styles from "./pace-chart.module.css";

/** The chart's frame: the small multiples, and the larger one in the dialog. */
export type Frame = { w: number; h: number; left: number; right: number; top: number; bottom: number; font: number; ticks: number; everyRound: boolean };
export const SMALL: Frame = { w: 300, h: 150, left: 36, right: 292, top: 10, bottom: 124, font: 10, ticks: 2, everyRound: false };
export const LARGE: Frame = { w: 960, h: 400, left: 52, right: 944, top: 14, bottom: 360, font: 12, ticks: 4, everyRound: true };

type Point = { round: PaceRound; gap: number | null; time: number | null };

/** What a team did in one round, in words. */
function RoundResult({ point }: { point: Point }) {
  if (point.round.fastest === null) return <>no qualifying stored</>;
  if (point.gap === null || point.time === null) return <>no time</>;
  const time = <span className="num">{lapTime(point.time)}</span>;
  if (point.gap === 0) return <>fastest car · {time}</>;
  return <><span className="num">{gapPct(point.gap)}</span> behind · {time}</>;
}

/** One team's line over the others', zero (the fastest car) at the top, with the round under the pointer read out below. */
export function PaceChart({ team, pace, frame }: { team: TeamPace; pace: CarPace; frame: Frame }) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const { rounds, ceiling } = pace;
  const { w: W, h: H, left: LEFT, right: RIGHT, top: TOP, bottom: BOTTOM } = frame;
  const n = rounds.length;
  const x = (i: number) => (n === 1 ? (LEFT + RIGHT) / 2 : LEFT + (i / (n - 1)) * (RIGHT - LEFT));
  // Further behind is further down, cut off at the shared ceiling.
  const y = (g: number) => TOP + (Math.min(g, ceiling) / ceiling) * (BOTTOM - TOP);
  const ticks = frame.ticks > 2 ? roundTicks(ceiling, frame.ticks) : [0, ceiling / 2, ceiling];
  const tickLabel = (t: number) => (t === 0 ? "0" : `${Number(t.toFixed(2))}%`);
  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - box.left) / box.width;
    setHover(Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))));
  };
  const h: Point | null = hover === null ? null : { round: rounds[hover], gap: team.gaps[hover], time: team.times[hover] };
  const mark = frame.font / 2.5;

  return (
    <>
      {/* The large chart can scroll sideways on a phone, so its frame is reachable from the keyboard. */}
      <ChartFrame label={frame === LARGE ? `${team.team} chart` : undefined} canvasClassName={frame === LARGE ? styles.large : styles.small}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="map"
          role="img"
          aria-label={`${team.team}: gap to the fastest car in each qualifying of the season, ${typicalGap(team)}${team.fastest ? `, fastest in ${team.fastest}` : ""}. The table below lists every round.`}
        >
          <g stroke="#2e3542" strokeWidth={1}>
            {ticks.map((t) => <line key={t} x1={LEFT} x2={RIGHT} y1={y(t)} y2={y(t)} />)}
          </g>
          <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={frame.font}>
            {ticks.map((t) => <text key={t} x={LEFT - 6} y={y(t) + frame.font * 0.35} textAnchor="end">{tickLabel(t)}</text>)}
            {frame.everyRound
              ? rounds.map((r, i) => <text key={r.round} x={x(i)} y={H - 16} textAnchor="middle">R{r.round}</text>)
              : (
                <>
                  {n > 1 && <text x={x(0)} y={H - 10} textAnchor="start">R{rounds[0].round}</text>}
                  <text x={x(n - 1)} y={H - 10} textAnchor="end">R{rounds[n - 1].round}</text>
                </>
              )}
          </g>
          {/* Every other team, for context. */}
          <g fill="none" stroke="#3b4252" strokeWidth={1} strokeLinejoin="round">
            {pace.teams.filter((t) => t !== team).flatMap((t) => lineSegments(t.gaps, x, y).map((pts, i) => <polyline key={`${t.team}-${i}`} points={pts} />))}
          </g>
          <g fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
            {lineSegments(team.gaps, x, y).map((pts, i) => (pts.includes(" ") ? <polyline key={i} points={pts} /> : null))}
          </g>
          {/* Lone points (a round between two gaps), and rounds off the scale, marked where they leave it. */}
          {team.gaps.map((g, i) => {
            if (g === null) return null;
            const alone = (i === 0 || team.gaps[i - 1] === null) && (i === n - 1 || team.gaps[i + 1] === null);
            if (g > ceiling) return <path key={i} d={`M${x(i) - mark * 1.6} ${BOTTOM - 1} L${x(i) + mark * 1.6} ${BOTTOM - 1} L${x(i)} ${BOTTOM + mark * 2} Z`} fill="var(--text)" />;
            return alone ? <circle key={i} cx={x(i)} cy={y(g)} r={mark} fill="var(--text)" /> : null;
          })}
          {hover !== null && (
            <>
              <line x1={x(hover)} x2={x(hover)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />
              {team.gaps[hover] !== null && <circle cx={x(hover)} cy={y(team.gaps[hover]!)} r={4.5} fill="var(--text)" stroke="var(--panel)" strokeWidth={2} />}
            </>
          )}
          <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" {...pointer.props(onMove)} />
        </svg>
      </ChartFrame>
      {/* The round under the pointer, read out below the chart rather than over it, so nothing covers the line. */}
      <p className={styles.readout} role="status">
        {h === null ? (
          <span className="muted">Point at a round for its time</span>
        ) : (
          <>
            <span className="muted">R{h.round.round} · {h.round.label}</span> <RoundResult point={h} />
          </>
        )}
      </p>
    </>
  );
}
