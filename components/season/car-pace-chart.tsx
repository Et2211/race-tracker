"use client";

import { useEffect, useRef, useState } from "react";
import { useChartPointer } from "@/components/use-chart-pointer";
import { roundTicks, type CarPace, type PaceRound, type TeamPace } from "@/lib/season/car-pace";
import { IconButton } from "@/components/atoms/icon-button";
import { Swatch } from "@/components/atoms/swatch";
import { buttonClass } from "@/components/atoms/button";

/** The chart's frame: the small multiples, and the larger one in the dialog. */
type Frame = { w: number; h: number; left: number; right: number; top: number; bottom: number; font: number; ticks: number; everyRound: boolean };
const SMALL: Frame = { w: 300, h: 150, left: 36, right: 292, top: 10, bottom: 124, font: 10, ticks: 2, everyRound: false };
const LARGE: Frame = { w: 960, h: 400, left: 52, right: 944, top: 14, bottom: 360, font: 12, ticks: 4, everyRound: true };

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

const typically = (t: TeamPace) => (t.median === null ? "no times" : t.median === 0 ? "typically fastest" : `typically ${pct(t.median)} back`);

/** One team's line over the others', zero (the fastest car) at the top, with the round under the pointer read out below. */
function PaceChart({ team, pace, frame }: { team: TeamPace; pace: CarPace; frame: Frame }) {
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
      <div className="chart-wrap" {...(frame === LARGE ? { tabIndex: 0, role: "region", "aria-label": `${team.team} chart` } : {})}>
        <div className="chart-canvas multiple-canvas">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="map"
            role="img"
            aria-label={`${team.team}: gap to the fastest car in each qualifying of the season, ${typically(team)}${team.fastest ? `, fastest in ${team.fastest}` : ""}. The table below lists every round.`}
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
              {pace.teams.filter((t) => t !== team).flatMap((t) => segments(t.gaps, x, y).map((pts, i) => <polyline key={`${t.team}-${i}`} points={pts} />))}
            </g>
            <g fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
              {segments(team.gaps, x, y).map((pts, i) => (pts.includes(" ") ? <polyline key={i} points={pts} /> : null))}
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
        </div>
      </div>
      {/* The round under the pointer, read out below the chart rather than over it, so nothing covers the line. */}
      <p className="multiple-readout" role="status">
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

function TeamName({ team }: { team: TeamPace }) {
  return (
    <>
      <Swatch colour={team.colour} />
      <span className="multiple-name">{team.team}</span>
    </>
  );
}

/** One of the small multiples, with a button to see it larger. */
function TeamPanel({ team, pace, onExpand }: { team: TeamPace; pace: CarPace; onExpand: () => void }) {
  return (
    <figure className="multiple">
      <figcaption className="multiple-head">
        <TeamName team={team} />
        <IconButton label={`Show ${team.team} larger`} title="Show larger" onClick={onExpand}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </IconButton>
      </figcaption>
      <p className="multiple-sub muted num">{typically(team)}{team.fastest ? ` · fastest ${team.fastest}×` : ""}</p>
      <PaceChart team={team} pace={pace} frame={SMALL} />
    </figure>
  );
}

/** A team's chart near full size, as a modal dialog: Escape, the close button or a click outside closes it. */
function PaceDialog({ team, pace, onClose }: { team: TeamPace; pace: CarPace; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  // No close() on cleanup: React's development double-mount would close it straight away, and the
  // "close" event would then unmount it. Taking the element out of the page ends the modal anyway.
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="chart-dialog"
      aria-labelledby="pace-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // the backdrop
      }}
    >
      <div className="chart-dialog-body">
        <header className="chart-dialog-head">
          <h3 id="pace-dialog-title" className="multiple-head">
            <TeamName team={team} />
          </h3>
          <span className="muted num">{typically(team)}{team.fastest ? ` · fastest ${team.fastest}×` : ""}</span>
          <button type="button" className={buttonClass("tab", "dialog-close")} onClick={onClose}>Close</button>
        </header>
        <PaceChart team={team} pace={pace} frame={LARGE} />
      </div>
    </dialog>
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
            <Swatch colour={t.colour} />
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
  const [expanded, setExpanded] = useState<string | null>(null);
  const stored = pace.rounds.filter((r) => r.fastest !== null).length;
  const open = pace.teams.find((t) => t.team === expanded) ?? null;
  if (stored < 2) return <p className="note">The car pace charts start once two qualifying sessions of {year} are stored.</p>;
  return (
    <>
      <Ranking pace={pace} />
      <div className="multiples">
        {pace.teams.map((t) => <TeamPanel key={t.team} team={t} pace={pace} onExpand={() => setExpanded(t.team)} />)}
      </div>
      {open && <PaceDialog team={open} pace={pace} onClose={() => setExpanded(null)} />}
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
