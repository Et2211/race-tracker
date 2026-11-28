"use client";

import { useState } from "react";
import { useChartPointer } from "@/components/use-chart-pointer";
import type { CarPace, PaceRound, TeamPace } from "@/lib/season/car-pace";

const W = 300;
const H = 150;
const LEFT = 36;
const RIGHT = 292;
const TOP = 10;
const BOTTOM = 124;

const pct = (g: number) => `${g < 0.995 ? g.toFixed(2) : g.toFixed(1)}%`;
const lapTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`;

/** Line segments through the points that exist; a missing round breaks the line. */
function segments(values: (number | null)[], x: (i: number) => number, y: (v: number) => number): string[] {
  const out: string[] = [];
  let run: string[] = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (run.length) out.push(run.join(" "));
      run = [];
    } else run.push(`${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  });
  if (run.length) out.push(run.join(" "));
  return out;
}

type Point = { round: PaceRound; gap: number | null; time: number | null };

/** What a team did in one round, in words. */
function RoundResult({ point }: { point: Point }) {
  if (point.round.fastest === null) return <>no qualifying stored</>;
  if (point.gap === null || point.time === null) return <>no time</>;
  const time = <span className="num">{lapTime(point.time)}</span>;
  if (point.gap === 0) return <>fastest car · {time}</>;
  return <><span className="num">{pct(point.gap)}</span> behind · {time}</>;
}

function TeamPanel({ team, pace }: { team: TeamPace; pace: CarPace }) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const { rounds, ceiling } = pace;
  const n = rounds.length;
  const x = (i: number) => (n === 1 ? (LEFT + RIGHT) / 2 : LEFT + (i / (n - 1)) * (RIGHT - LEFT));
  // Zero (the fastest car) at the top; further behind is further down, cut off at the shared ceiling.
  const y = (g: number) => TOP + (Math.min(g, ceiling) / ceiling) * (BOTTOM - TOP);
  const ticks = [0, ceiling / 2, ceiling];
  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - box.left) / box.width;
    setHover(Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))));
  };
  const h: Point | null = hover === null ? null : { round: rounds[hover], gap: team.gaps[hover], time: team.times[hover] };

  return (
    <figure className="multiple">
      <figcaption className="multiple-head">
        <span className="swatch" style={{ background: team.colour }} aria-hidden="true" />
        <span className="multiple-name">{team.team}</span>
        <span className="muted num">{team.median === null ? "no times" : team.median === 0 ? "typically fastest" : `typically ${pct(team.median)} back`}</span>
      </figcaption>
      <div className="chart-wrap">
        <div className="chart-canvas multiple-canvas">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="map"
            role="img"
            aria-label={`${team.team}: gap to the fastest car in each qualifying of the season, typically ${team.median === null ? "no times" : pct(team.median)}${team.fastest ? `, fastest in ${team.fastest}` : ""}. The table below lists every round.`}
          >
            <g stroke="#2e3542" strokeWidth={1}>
              {ticks.map((t) => <line key={t} x1={LEFT} x2={RIGHT} y1={y(t)} y2={y(t)} />)}
            </g>
            <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={10}>
              {ticks.map((t) => <text key={t} x={LEFT - 6} y={y(t) + 3.5} textAnchor="end">{t === 0 ? "0" : `${t % 1 ? t.toFixed(2) : t}%`}</text>)}
              {n > 1 && <text x={x(0)} y={H - 10} textAnchor="start">R{rounds[0].round}</text>}
              <text x={x(n - 1)} y={H - 10} textAnchor="end">R{rounds[n - 1].round}</text>
            </g>
            {/* Every other team, for context. */}
            <g fill="none" stroke="#3b4252" strokeWidth={1} strokeLinejoin="round">
              {pace.teams.filter((t) => t !== team).flatMap((t) => segments(t.gaps, x, y).map((pts, i) => <polyline key={`${t.team}-${i}`} points={pts} />))}
            </g>
            <g fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
              {segments(team.gaps, x, y).map((pts, i) => (pts.includes(" ") ? <polyline key={i} points={pts} /> : null))}
            </g>
            {/* Lone points (a round between two gaps), and rounds off the scale, marked where they leave it. */}
            {team.gaps.map((g, i) => {
              if (g === null) return null;
              const alone = (i === 0 || team.gaps[i - 1] === null) && (i === n - 1 || team.gaps[i + 1] === null);
              if (g > ceiling) return <path key={i} d={`M${x(i) - 4} ${BOTTOM - 1} L${x(i) + 4} ${BOTTOM - 1} L${x(i)} ${BOTTOM + 5} Z`} fill="var(--text)" />;
              return alone ? <circle key={i} cx={x(i)} cy={y(g)} r={2.5} fill="var(--text)" /> : null;
            })}
            {hover !== null && (
              <>
                <line x1={x(hover)} x2={x(hover)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />
                {team.gaps[hover] !== null && <circle cx={x(hover)} cy={y(team.gaps[hover]!)} r={4.5} fill="var(--text)" stroke="var(--panel)" strokeWidth={2} />}
              </>
            )}
            <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" {...pointer.props(onMove)} />
          </svg>
        </div>
      </div>
      {/* The point under the pointer, read out below the chart rather than over it, so nothing covers the line. */}
      <p className="multiple-readout" role="status">
        {h === null ? (
          <span className="muted">Point at a round for its time</span>
        ) : (
          <>
            <span className="muted">R{h.round.round} · {h.round.label}</span> <RoundResult point={h} />
          </>
        )}
      </p>
    </figure>
  );
}

/** Each team's typical gap, fastest first: the season in one list. */
function Ranking({ pace }: { pace: CarPace }) {
  const max = Math.max(...pace.teams.map((t) => t.median ?? 0), 0.01);
  return (
    <ol className="rank" aria-label="Typical gap to the fastest car, fastest team first">
      {pace.teams.map((t) => (
        <li key={t.team}>
          <span className="rank-name">
            <span className="swatch" style={{ background: t.colour }} aria-hidden="true" />
            {t.team}
          </span>
          <span className="rank-bar" aria-hidden="true">
            <span style={{ width: `${((t.median ?? 0) / max) * 100}%` }} />
          </span>
          <span className="num rank-value">{t.median === null ? "–" : t.median === 0 ? "fastest" : pct(t.median)}</span>
          <span className="muted rank-extra">{t.fastest ? `fastest ${t.fastest}×` : ""}</span>
        </li>
      ))}
    </ol>
  );
}

export function CarPaceChart({ pace, year }: { pace: CarPace; year: number }) {
  const stored = pace.rounds.filter((r) => r.fastest !== null).length;
  if (stored < 2) return <p className="note">The car pace charts start once two qualifying sessions of {year} are stored.</p>;
  return (
    <>
      <Ranking pace={pace} />
      <div className="multiples">
        {pace.teams.map((t) => <TeamPanel key={t.team} team={t} pace={pace} />)}
      </div>
      <details className="chart-table">
        <summary>Gap to the fastest car by round, as a table</summary>
        <div className="scroll" tabIndex={0} role="region" aria-label="Gap to the fastest car by round">
          <table className="timing">
            <thead>
              <tr>
                <th scope="col" className="left">Team</th>
                {pace.rounds.map((r) => <th key={r.round} scope="col" title={r.label}>R{r.round}</th>)}
                <th scope="col">Typical</th>
              </tr>
            </thead>
            <tbody>
              {pace.teams.map((t) => (
                <tr key={t.team}>
                  <th scope="row" className="left">{t.team}</th>
                  {t.gaps.map((g, i) => <td key={i} className="num">{g === null ? "–" : g === 0 ? "0" : g.toFixed(2)}</td>)}
                  <td className="num strong">{t.median === null ? "–" : t.median.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
