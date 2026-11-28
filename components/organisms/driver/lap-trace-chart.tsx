"use client";

import { useState } from "react";
import { ChartFrame } from "@/components/molecules/chart/chart-frame";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import { ChartTooltip, tooltipLeft } from "@/components/molecules/chart/chart-tooltip";
import { TooltipRow } from "@/components/molecules/chart/tooltip-row";
import { useChartPointer } from "@/components/molecules/chart/use-chart-pointer";
import { Legend } from "@/components/molecules/legend";
import { LegendLine } from "@/components/molecules/legend-line";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { valueAt, type deltaTrace, type LapOption } from "@/lib/driver/lap-compare";
import type { Corner } from "@/lib/driver/corners";
import type { LapTrace } from "@/lib/driver/lap-trace";
import { TeamBar } from "@/components/atoms/team-bar";

const WIDTH = 860;
const LEFT = 64;
const RIGHT = 830;
const GAP = 26;
type Panel = { key: "speed" | "delta" | "throttle" | "brake" | "gear"; label: string; h: number };
const PANELS: Panel[] = [
  { key: "speed", label: "Speed km/h", h: 170 },
  { key: "delta", label: "Gap, s", h: 90 },
  { key: "throttle", label: "Throttle %", h: 60 },
  { key: "brake", label: "Brake", h: 30 },
  { key: "gear", label: "Gear", h: 70 },
];

/** Panels stacked with a shared distance axis. */
const BOXES = PANELS.reduce<(Panel & { top: number; bottom: number })[]>((out, panel) => {
  const top = (out.length ? out.at(-1)!.bottom : 0) + GAP;
  return [...out, { ...panel, top, bottom: top + panel.h }];
}, []);
const HEIGHT = BOXES.at(-1)!.bottom + 30;

/**
 * Speed, the gap, throttle, brake and gear along the lap for one or two laps, stacked on a shared
 * distance axis, with the speeds every 200 m as a table.
 */
export function LapTraceChart({
  lapA,
  lapB,
  traceA,
  traceB,
  delta,
  nameA,
  nameB,
  sectors,
  corners,
  view,
}: {
  lapA: LapOption;
  lapB: LapOption | null;
  traceA: LapTrace | null;
  traceB: LapTrace | null;
  delta: ReturnType<typeof deltaTrace> | null;
  nameA: string;
  nameB: string;
  /** Sector boundaries along the lap, metres. */
  sectors: [number, number] | null;
  /** Corners to label along the top of the speed chart. */
  corners: Corner[] | null;
  view: StaticView;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const pointer = useChartPointer(hover !== null, () => setHover(null));
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  const colour = (driver: number) => view.drivers[driver]?.colour ?? "var(--muted)";
  const length = Math.max(traceA?.length ?? 0, traceB?.length ?? 0, 1);
  const xForDistance = (distance: number) => LEFT + (distance / length) * (RIGHT - LEFT);
  const boxes = BOXES;
  const both = [traceA, traceB].filter(Boolean) as LapTrace[];
  const speedMax = Math.ceil(Math.max(...both.flatMap((lap) => [...lap.speed]), 100) / 50) * 50;
  const speedMin = Math.floor(Math.min(...both.flatMap((lap) => [...lap.speed]), speedMax) / 50) * 50;
  const deltaMax = delta ? Math.max(0.2, Math.ceil(Math.max(...delta.delta.map(Math.abs)) * 5) / 5) : 1;
  const scale = (box: (typeof BOXES)[number], value: number, lo: number, hi: number) => box.bottom - ((value - lo) / (hi - lo || 1)) * (box.bottom - box.top);
  const box = (key: Panel["key"]) => boxes.find((candidate) => candidate.key === key)!;
  const path = (lap: LapTrace, channel: "speed" | "throttle" | "gear", lo: number, hi: number, step = false) => {
    const bx = box(channel);
    let out = "";
    for (let index = 0; index < lap.d.length; index++) {
      const px = xForDistance(lap.d[index]).toFixed(1);
      const py = scale(bx, lap[channel][index], lo, hi).toFixed(1);
      if (index === 0) out += `M${px} ${py}`;
      else if (step) out += `H${px}V${py}`;
      else out += `L${px} ${py}`;
    }
    return out;
  };
  const brakeRuns = (lap: LapTrace) => {
    const runs: [number, number][] = [];
    for (let index = 0; index < lap.d.length; index++) {
      if (!lap.brake[index]) continue;
      const end = index + 1 < lap.d.length ? lap.d[index + 1] : lap.d[index];
      const last = runs.at(-1);
      if (last && Math.abs(last[1] - lap.d[index]) < 1) last[1] = end;
      else runs.push([lap.d[index], end]);
    }
    return runs;
  };
  const kmTicks = Array.from({ length: Math.floor(length / 1000) + 1 }, (_, index) => index * 1000);
  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(length, ((event.clientX - bounds.left) / bounds.width) * length)));
  };
  const deltaAt = (distance: number) => {
    if (!delta) return null;
    const sample = Math.min(delta.d.length - 1, Math.max(0, Math.round(distance / (delta.d[1] - delta.d[0] || 10))));
    return delta.delta[sample];
  };

  return (
    <>
      <Legend>
        <LegendLine colour={colour(lapA.driver)}>{nameA}</LegendLine>
        {lapB && <LegendLine colour={colour(lapB.driver)} dashed>{nameB}</LegendLine>}
      </Legend>
      <ChartFrame label="Lap comparison charts">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label={`Speed, gap, throttle, brake and gear along the lap for ${nameA}${lapB ? ` and ${nameB}` : ""}. The table above compares the sectors; the table below gives speeds every 200 metres.`}>
          {boxes.map((bx) => (
            <g key={bx.key}>
              <text x={LEFT} y={bx.top - 9} fill="var(--muted)" fontFamily="var(--sans)" fontWeight={600} fontSize={11} letterSpacing="0.06em">{bx.label.toUpperCase()}</text>
              <line x1={LEFT} x2={RIGHT} y1={bx.bottom} y2={bx.bottom} stroke="#2e3542" strokeWidth={1} />
            </g>
          ))}
          {sectors && sectors.map((sector, index) => (
            <g key={index}>
              <line x1={xForDistance(sector)} x2={xForDistance(sector)} y1={4} y2={HEIGHT - 18} stroke="var(--border-strong)" strokeWidth={1} />
              <text x={xForDistance(sector) + 4} y={HEIGHT - 20} fill="var(--muted)" fontFamily="var(--mono)" fontSize={10}>S{index + 2}</text>
            </g>
          ))}
          {corners?.map((corner) => (
            <text key={corner.label} x={xForDistance(corner.d)} y={box("speed").top - 9} textAnchor="middle" fill="var(--muted)" fontFamily="var(--mono)" fontSize={9}>{corner.label}</text>
          ))}
          {/* Speed */}
          {[speedMin, (speedMin + speedMax) / 2, speedMax].map((speed) => (
            <g key={speed}>
              <line x1={LEFT} x2={RIGHT} y1={scale(box("speed"), speed, speedMin, speedMax)} y2={scale(box("speed"), speed, speedMin, speedMax)} stroke="#2e3542" strokeWidth={1} />
              <text x={LEFT - 8} y={scale(box("speed"), speed, speedMin, speedMax) + 4} textAnchor="end" fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>{speed}</text>
            </g>
          ))}
          {traceA && <path d={path(traceA, "speed", speedMin, speedMax)} fill="none" stroke={colour(lapA.driver)} strokeWidth={2} strokeLinejoin="round" />}
          {traceB && lapB && <path d={path(traceB, "speed", speedMin, speedMax)} fill="none" stroke={colour(lapB.driver)} strokeWidth={2} strokeDasharray="6 4" strokeLinejoin="round" />}
          {/* Gap: above the line, A is ahead. */}
          {delta && (
            <g>
              <line x1={LEFT} x2={RIGHT} y1={scale(box("delta"), 0, -deltaMax, deltaMax)} y2={scale(box("delta"), 0, -deltaMax, deltaMax)} stroke="var(--border-strong)" strokeWidth={1} />
              <text x={LEFT - 8} y={box("delta").top + 8} textAnchor="end" fill="var(--muted)" fontFamily="var(--mono)" fontSize={10}>+{deltaMax.toFixed(1)}</text>
              <text x={LEFT - 8} y={box("delta").bottom} textAnchor="end" fill="var(--muted)" fontFamily="var(--mono)" fontSize={10}>−{deltaMax.toFixed(1)}</text>
              <path d={delta.d.map((distance, index) => `${index ? "L" : "M"}${xForDistance(distance).toFixed(1)} ${scale(box("delta"), delta.delta[index], -deltaMax, deltaMax).toFixed(1)}`).join("")} fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" />
              <text x={RIGHT} y={box("delta").top + 10} textAnchor="end" fill="var(--muted)" fontFamily="var(--sans)" fontSize={11}>↑ {nameA} ahead</text>
              <text x={RIGHT} y={box("delta").bottom - 4} textAnchor="end" fill="var(--muted)" fontFamily="var(--sans)" fontSize={11}>↓ {nameB} ahead</text>
            </g>
          )}
          {traceA && <path d={path(traceA, "throttle", 0, 100)} fill="none" stroke={colour(lapA.driver)} strokeWidth={2} strokeLinejoin="round" />}
          {traceB && lapB && <path d={path(traceB, "throttle", 0, 100)} fill="none" stroke={colour(lapB.driver)} strokeWidth={2} strokeDasharray="6 4" strokeLinejoin="round" />}
          {/* Brake: one strip per lap. */}
          {[traceA, traceB].map((lap, index) =>
            lap ? (
              <g key={index}>
                {brakeRuns(lap).map(([from, to]) => (
                  <rect key={from} x={xForDistance(from)} y={box("brake").top + index * (box("brake").h / 2) + 1} width={Math.max(1.5, xForDistance(to) - xForDistance(from))} height={box("brake").h / 2 - 3} rx={2} fill={index ? "none" : colour(lap.driver)} stroke={index ? colour(lap.driver) : "none"} strokeWidth={index ? 1.5 : 0} />
                ))}
              </g>
            ) : null,
          )}
          {traceA && <path d={path(traceA, "gear", 1, 8, true)} fill="none" stroke={colour(lapA.driver)} strokeWidth={2} />}
          {traceB && lapB && <path d={path(traceB, "gear", 1, 8, true)} fill="none" stroke={colour(lapB.driver)} strokeWidth={2} strokeDasharray="6 4" />}
          {kmTicks.map((distance) => <text key={distance} x={xForDistance(distance)} y={HEIGHT - 4} textAnchor="middle" fill="var(--muted)" fontFamily="var(--mono)" fontSize={11}>{distance / 1000} km</text>)}
          {hover !== null && <line x1={xForDistance(hover)} x2={xForDistance(hover)} y1={4} y2={HEIGHT - 18} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
          <rect x={LEFT} y={0} width={RIGHT - LEFT} height={HEIGHT - 18} fill="transparent" {...pointer.props(onMove)} />
        </svg>
        {hover !== null && (
          <ChartTooltip left={tooltipLeft(xForDistance(hover), WIDTH)} title={<>{Math.round(hover)} m</>}>
            {both.map((lap, index) => (
              <TooltipRow key={index} style={{ fontSize: 14 }}>
                <TeamBar colour={colour(lap.driver)} height={12} width={3} />
                <span>{code(lap.driver)} L{lap.lap}</span>
                <span className="num" style={{ marginLeft: "auto" }}>
                  {Math.round(valueAt(lap, "speed", hover))} km/h · {Math.round(valueAt(lap, "throttle", hover))}% · G{valueAt(lap, "gear", hover)}
                  {valueAt(lap, "brake", hover) ? " · brake" : ""}
                </span>
              </TooltipRow>
            ))}
            {deltaAt(hover) !== null && <div className="note">{Math.abs(deltaAt(hover)!) < 0.005 ? "Level" : `${deltaAt(hover)! > 0 ? nameA : nameB} ahead by ${Math.abs(deltaAt(hover)!).toFixed(2)} s`}</div>}
          </ChartTooltip>
        )}
      </ChartFrame>
      <p className="note">
        Car data comes about four times a second, so at top speed the samples are some 20 m apart: braking points and slowest speeds are good to a few metres and km/h. Times are pinned to the official lap and sector times, so the gap is exact at each sector line and good to about a tenth of a second in between. The brake channel is only on or off.
      </p>
      <ChartTable summary="Speeds every 200 m as a table" label="Speeds every 200 metres">
        <table className="timing">
          <thead>
            <tr>
              <th scope="col" className="left">Distance</th>
              {both.map((lap) => <th key={`${lap.driver}-${lap.lap}`} scope="col">{code(lap.driver)} L{lap.lap}</th>)}
              {delta && <th scope="col">Gap</th>}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.floor(Math.min(...both.map((lap) => lap.length)) / 200) + 1 }, (_, index) => index * 200).map((distance) => (
              <tr key={distance}>
                <th scope="row" className="left">{distance} m</th>
                {both.map((lap) => <td key={`${lap.driver}-${lap.lap}`} className="num">{Math.round(valueAt(lap, "speed", distance))} km/h</td>)}
                {delta && <td className="num">{(() => { const gap = deltaAt(distance)!; return Math.abs(gap) < 0.005 ? "level" : `${gap > 0 ? code(lapA.driver) : code(lapB!.driver)} +${Math.abs(gap).toFixed(2)} s`; })()}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </ChartTable>
    </>
  );
}
