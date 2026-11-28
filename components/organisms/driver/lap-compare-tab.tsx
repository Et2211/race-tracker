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
  a,
  b,
  onA,
  onB,
  traces,
  sectors,
  corners,
  view,
}: {
  options: LapOption[];
  driver: number;
  a: LapOption | null;
  b: LapOption | null;
  onA: (o: LapOption) => void;
  onB: (o: LapOption) => void;
  traces: { a: TraceState | null; b: TraceState | null };
  /** Sector boundaries along the lap, metres. */
  sectors: [number, number] | null;
  /** Corners to label along the top of the speed chart. */
  corners: Corner[] | null;
  view: StaticView;
}) {
  const code = (n: number) => view.drivers[n]?.code ?? `#${n}`;
  const mine = options.filter((o) => o.driver === driver);
  const ta = isTrace(traces.a) ? traces.a : null;
  const tb = isTrace(traces.b) ? traces.b : null;
  const delta = useMemo(() => (ta && tb ? deltaTrace(ta, tb) : null), [ta, tb]);

  if (!mine.length || !a) return <p className="note">No completed laps yet.</p>;

  const nameA = `${code(a.driver)} L${a.lap}`;
  const nameB = b ? `${code(b.driver)} L${b.lap}` : "";
  const problem = (s: TraceState | null, name: string) => (s === "loading" ? `Car data for ${name} is still downloading; the comparison appears once it has loaded.` : s && "error" in s ? `${name}: ${s.error}` : null);
  const problems = [problem(traces.a, nameA), b ? problem(traces.b, nameB) : null].filter(Boolean) as string[];
  const both = [ta, tb].filter(Boolean) as LapTrace[];

  return (
    <TabBody>
      <LapPickers options={options} driver={driver} a={a} b={b} onA={onA} onB={onB} view={view} />
      {b && <LapSectorTable a={a} b={b} ta={ta} tb={tb} nameA={nameA} nameB={nameB} />}
      {problems.map((p) => <p key={p} className="note" role="status">{p}</p>)}
      {both.length > 0 && <LapTraceChart a={a} b={b} ta={ta} tb={tb} delta={delta} nameA={nameA} nameB={nameB} sectors={sectors} corners={corners} view={view} />}
    </TabBody>
  );
}
