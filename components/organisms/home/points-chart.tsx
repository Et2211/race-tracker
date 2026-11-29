"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import { ChartTooltip, tooltipLeft } from "@/components/molecules/chart/chart-tooltip";
import { TooltipRow } from "@/components/molecules/chart/tooltip-row";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import type { Progression } from "@/lib/home/data";
import { panelClass } from "@/components/atoms/panel";
import { PlainLink } from "@/components/atoms/plain-link";
import { driverHref } from "@/lib/season/links";
import { TeamBar } from "@/components/atoms/team-bar";

const WIDTH = 720;
const HEIGHT = 300;
const LEFT = 44;
const RIGHT = 640;
const TOP = 16;
const BOTTOM = 260;

/** Points of the current top five after each round. Team colours come from the data. */
export function PointsChart({ progression, year }: { progression: Progression; year: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const { rounds, series } = progression;
  if (rounds.length < 2) return <p className="note">The points chart starts after the second round.</p>;

  const max = Math.max(...series.flatMap((driverSeries) => driverSeries.points.filter((point): point is number => point !== null)), 1);
  const step = max > 300 ? 100 : max > 120 ? 50 : 25;
  const top = Math.ceil(max / step) * step;
  const xForRound = (roundIndex: number) => LEFT + (roundIndex / (rounds.length - 1)) * (RIGHT - LEFT);
  const yForPoints = (points: number) => BOTTOM - (points / top) * (BOTTOM - TOP);
  const ticks = Array.from({ length: top / step + 1 }, (_, index) => index * step);
  const labelEvery = Math.ceil(rounds.length / 8);

  // Direct labels at the line ends, nudged apart so they never overlap.
  const ends = series
    .map((driverSeries) => {
      const lastIndex = driverSeries.points.findLastIndex((point) => point !== null);
      return { driverSeries: driverSeries, y: lastIndex >= 0 ? yForPoints(driverSeries.points[lastIndex]!) : BOTTOM };
    })
    .sort((first, second) => first.y - second.y);
  for (let index = 1; index < ends.length; index++) if (ends[index].y - ends[index - 1].y < 14) ends[index].y = ends[index - 1].y + 14;

  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * (RIGHT - LEFT);
    setHover(Math.max(0, Math.min(rounds.length - 1, Math.round((px / (RIGHT - LEFT)) * (rounds.length - 1)))));
  };

  return (
    <section className={panelClass()} aria-labelledby="points-title">
      <div className="split">
        <h2 id="points-title">Points through {year}</h2>
        <div className="legend" aria-hidden="true">
          {series.map((driverSeries) => (
            <span key={driverSeries.driver}>
              <svg width="22" height="8"><line x1="1" y1="4" x2="21" y2="4" stroke={driverSeries.colour} strokeWidth="2.5" strokeDasharray={driverSeries.dashed ? "5 3" : undefined} /></svg>
              {driverSeries.code}
            </span>
          ))}
        </div>
      </div>
      <ChartFrame>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label={`Line chart of championship points after each round of ${year} for ${series.map((driverSeries) => driverSeries.code).join(", ")}. The standings table above lists the current points.`}>
          <g stroke="#2e3542" strokeWidth={1}>
            {ticks.map((tick) => <line key={tick} x1={LEFT} x2={RIGHT} y1={yForPoints(tick)} y2={yForPoints(tick)} />)}
          </g>
          <g fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>
            {ticks.map((tick) => <text key={tick} x={LEFT - 8} y={yForPoints(tick) + 4} textAnchor="end">{tick}</text>)}
            {rounds.map((round, index) => (index % labelEvery === 0 || index === rounds.length - 1 ? <text key={index} x={xForRound(index)} y={HEIGHT - 18} textAnchor="middle">R{round.round}</text> : null))}
          </g>
          {hover !== null && <line x1={xForRound(hover)} x2={xForRound(hover)} y1={TOP} y2={BOTTOM} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
          {series.map((driverSeries) => {
            const pts = driverSeries.points.map((point, index) => (point === null ? null : `${xForRound(index).toFixed(1)},${yForPoints(point).toFixed(1)}`)).filter(Boolean);
            return (
              <g key={driverSeries.driver}>
                <polyline points={pts.join(" ")} fill="none" stroke={driverSeries.colour} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={driverSeries.dashed ? "6 4" : undefined} />
                {hover !== null && driverSeries.points[hover] !== null && <circle cx={xForRound(hover)} cy={yForPoints(driverSeries.points[hover]!)} r={4.5} fill={driverSeries.colour} stroke="var(--panel)" strokeWidth={2} />}
              </g>
            );
          })}
          <g fontFamily="var(--cond)" fontWeight={700} fontSize={14} fill="var(--text)">
            {ends.map(({ driverSeries, y: labelY }) => (
              <text key={driverSeries.driver} x={RIGHT + 10} y={labelY + 5}>{driverSeries.code}</text>
            ))}
          </g>
          <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" {...pointer.props(onMove)} />
        </svg>
        {hover !== null && (
          <ChartTooltip left={tooltipLeft(xForRound(hover), WIDTH, 14)} title={<>R{rounds[hover].round} · {rounds[hover].label}</>}>
            {[...series]
              .sort((first, second) => (second.points[hover] ?? -1) - (first.points[hover] ?? -1))
              .map((driverSeries) => (
                <TooltipRow key={driverSeries.driver}>
                  <TeamBar colour={driverSeries.colour} height={12} width={3} />
                  <span>{driverSeries.code}</span>
                  <span className="num" style={{ marginLeft: "auto" }}>{driverSeries.points[hover] ?? "–"}</span>
                </TooltipRow>
              ))}
          </ChartTooltip>
        )}
      </ChartFrame>
      <ChartTable summary="Points by round as a table" label="Points by round">
        <table className="timing">
          <thead>
            <tr>
              <th scope="col" className="left">Driver</th>
              {rounds.map((round) => <th key={round.round} scope="col" title={round.label}>R{round.round}</th>)}
            </tr>
          </thead>
          <tbody>
            {series.map((driverSeries) => (
              <tr key={driverSeries.driver}>
                <th scope="row" className="left"><PlainLink href={driverHref(year, driverSeries.driver)}>{driverSeries.name || driverSeries.code}</PlainLink> #{driverSeries.driver}</th>
                {driverSeries.points.map((point, index) => <td key={index} className="num">{point ?? "–"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </ChartTable>
    </section>
  );
}
