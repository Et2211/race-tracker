"use client";

import { useMemo } from "react";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { deltaTrace, type LapOption } from "@/lib/driver/lap-compare";
import type { Corner } from "@/lib/driver/corners";
import { isTrace, type LapTrace, type TraceState } from "@/lib/driver/lap-trace";
import { LapPickers } from "./lap-pickers";
import { LapSectorTable } from "./lap-sector-table";
import { LapTraceChart } from "./lap-trace-chart";
import { TabBody } from "./tab-layout";

/** Two laps compared: pick them, their sectors side by side, then speed, throttle, brake and gear along the lap. */
export function LapCompareTab({
  options,
  driver,
  lapA,
  lapB,
  onLapA,
  onLapB,
  traces,
  sectors,
  corners,
  view,
}: {
  options: LapOption[];
  driver: number;
  lapA: LapOption | null;
  lapB: LapOption | null;
  onLapA: (o: LapOption) => void;
  onLapB: (o: LapOption) => void;
  traces: { a: TraceState | null; b: TraceState | null };
  /** Sector boundaries along the lap, metres. */
  sectors: [number, number] | null;
  /** Corners to label along the top of the speed chart. */
  corners: Corner[] | null;
  view: StaticView;
}) {
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  const mine = options.filter((option) => option.driver === driver);
  const traceA = isTrace(traces.a) ? traces.a : null;
  const traceB = isTrace(traces.b) ? traces.b : null;
  const delta = useMemo(() => (traceA && traceB ? deltaTrace(traceA, traceB) : null), [traceA, traceB]);

  if (!mine.length || !lapA) return <p className="note">No completed laps yet.</p>;

  const nameA = `${code(lapA.driver)} L${lapA.lap}`;
  const nameB = lapB ? `${code(lapB.driver)} L${lapB.lap}` : "";
  const problem = (state: TraceState | null, name: string) => (state === "loading" ? `Car data for ${name} is still downloading; the comparison appears once it has loaded.` : state && "error" in state ? `${name}: ${state.error}` : null);
  const problems = [problem(traces.a, nameA), lapB ? problem(traces.b, nameB) : null].filter(Boolean) as string[];
  const both = [traceA, traceB].filter(Boolean) as LapTrace[];

  return (
    <TabBody>
      <LapPickers options={options} driver={driver} lapA={lapA} lapB={lapB} onLapA={onLapA} onLapB={onLapB} view={view} />
      {lapB && <LapSectorTable lapA={lapA} lapB={lapB} traceA={traceA} traceB={traceB} nameA={nameA} nameB={nameB} />}
      {problems.map((problem) => <p key={problem} className="note" role="status">{problem}</p>)}
      {both.length > 0 && <LapTraceChart lapA={lapA} lapB={lapB} traceA={traceA} traceB={traceB} delta={delta} nameA={nameA} nameB={nameB} sectors={sectors} corners={corners} view={view} />}
    </TabBody>
  );
}
