import type { StaticView } from "@/lib/dashboard/snapshot";
import type { CornerRow, CornerSet } from "@/lib/driver/corners";
import type { LapOption } from "@/lib/driver/lap-compare";
import type { TraceState } from "@/lib/driver/lap-trace";
import { LapPickers } from "./lap-pickers";
import { TabBody } from "./tab-layout";
import { CornerSummary } from "./corner-summary";
import { CornerTable } from "./corner-table";

/** Two laps corner by corner: where each braked, the slowest and exit speeds, and the time gained. */
export function CornersTab({
  options,
  driver,
  a,
  b,
  onA,
  onB,
  traces,
  set,
  year,
  rows,
  view,
}: {
  options: LapOption[];
  driver: number;
  a: LapOption | null;
  b: LapOption | null;
  onA: (o: LapOption) => void;
  onB: (o: LapOption) => void;
  traces: { a: TraceState | null; b: TraceState | null };
  set: CornerSet | null;
  /** The year of the MultiViewer file the turns come from. */
  year: number | null;
  rows: CornerRow[] | null;
  view: StaticView;
}) {
  const code = (n: number) => view.drivers[n]?.code ?? `#${n}`;
  if (!a) return <p className="note">No completed laps yet.</p>;
  const nameA = `${code(a.driver)} L${a.lap}`;
  const nameB = b ? `${code(b.driver)} L${b.lap}` : "";
  const problem = (s: TraceState | null, name: string) => (s === "loading" ? `Car data for ${name} is still downloading.` : s && "error" in s ? `${name}: ${s.error}` : null);
  const problems = [problem(traces.a, nameA), b ? problem(traces.b, nameB) : null].filter(Boolean) as string[];

  return (
    <TabBody>
      <LapPickers options={options} driver={driver} a={a} b={b} onA={onA} onB={onB} view={view} />
      {problems.map((p) => <p key={p} className="note" role="status">{p}</p>)}
      {set && rows && b && (
        <>
          <CornerSummary rows={rows} a={a} b={b} nameA={nameA} code={code} />
          <CornerTable rows={rows} a={a} b={b} nameA={nameA} nameB={nameB} code={code} />
          <p className="note">
            {set.source === "multiviewer"
              ? `Turns numbered as on the official circuit map (MultiViewer's ${year ?? ""} circuit file). `
              : `This circuit has no turn map to use, so corners are found from ${nameA}'s speed: each place the car slowed by at least 25 km/h. They are numbered here (C1, C2…), not official turn numbers. `}
            Each corner covers up to 250 m before it and 150 m after, stopping halfway to the next. Braking before: how far before the corner the brake went on; – means no brake (a lift or flat out). Exit: speed 100 m after the slowest point, – when already braking for the next corner. Gained: time through the corner&apos;s stretch, + when {code(a.driver)} was quicker. With car data about four times a second, braking points and speeds are good to a few metres and km/h, and times to about a tenth.
          </p>
        </>
      )}
      {!b && <p className="note">Pick a lap to compare with.</p>}
    </TabBody>
  );
}
