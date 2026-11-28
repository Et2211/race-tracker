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
  lapA,
  lapB,
  onLapA,
  onLapB,
  traces,
  set,
  year,
  rows,
  view,
}: {
  options: LapOption[];
  driver: number;
  lapA: LapOption | null;
  lapB: LapOption | null;
  onLapA: (o: LapOption) => void;
  onLapB: (o: LapOption) => void;
  traces: { a: TraceState | null; b: TraceState | null };
  set: CornerSet | null;
  /** The year of the MultiViewer file the turns come from. */
  year: number | null;
  rows: CornerRow[] | null;
  view: StaticView;
}) {
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  if (!lapA) return <p className="note">No completed laps yet.</p>;
  const nameA = `${code(lapA.driver)} L${lapA.lap}`;
  const nameB = lapB ? `${code(lapB.driver)} L${lapB.lap}` : "";
  const problem = (state: TraceState | null, name: string) => (state === "loading" ? `Car data for ${name} is still downloading.` : state && "error" in state ? `${name}: ${state.error}` : null);
  const problems = [problem(traces.a, nameA), lapB ? problem(traces.b, nameB) : null].filter(Boolean) as string[];

  return (
    <TabBody>
      <LapPickers options={options} driver={driver} lapA={lapA} lapB={lapB} onLapA={onLapA} onLapB={onLapB} view={view} />
      {problems.map((problem) => <p key={problem} className="note" role="status">{problem}</p>)}
      {set && rows && lapB && (
        <>
          <CornerSummary rows={rows} lapA={lapA} lapB={lapB} nameA={nameA} code={code} />
          <CornerTable rows={rows} lapA={lapA} lapB={lapB} nameA={nameA} nameB={nameB} code={code} />
          <p className="note">
            {set.source === "multiviewer"
              ? `Turns numbered as on the official circuit map (MultiViewer's ${year ?? ""} circuit file). `
              : `This circuit has no turn map to use, so corners are found from ${nameA}'s speed: each place the car slowed by at least 25 km/h. They are numbered here (C1, C2…), not official turn numbers. `}
            Each corner covers up to 250 m before it and 150 m after, stopping halfway to the next. Braking before: how far before the corner the brake went on; – means no brake (a lift or flat out). Exit: speed 100 m after the slowest point, – when already braking for the next corner. Gained: time through the corner&apos;s stretch, + when {code(lapA.driver)} was quicker. With car data about four times a second, braking points and speeds are good to a few metres and km/h, and times to about a tenth.
          </p>
        </>
      )}
      {!lapB && <p className="note">Pick a lap to compare with.</p>}
    </TabBody>
  );
}
