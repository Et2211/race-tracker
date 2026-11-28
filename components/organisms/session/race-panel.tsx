import type { Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { RaceRow } from "@/lib/timing/race";
import { ledeClass, panelClass } from "@/components/atoms/panel";
import { ClassificationNote } from "./classification-note";
import { GapChart } from "./gap-chart";
import { RaceTable } from "./race-table";
import styles from "./race-panel.module.css";

/** The race: the order with gaps and splits, any official result that differs from it, and the leaders' gaps. */
export function RacePanel({ sessionName, view, rows, snapshot, selected, onSelect }: { sessionName: string; view: StaticView; rows: RaceRow[]; snapshot: Snapshot; selected: number | null; onSelect: (driver: number) => void }) {
  return (
    <section className={panelClass(styles.panel)}>
      <div>
        <h2>{sessionName} · splits</h2>
        <p className={ledeClass}>{snapshot.beforeStart ? "Starting grid. Timing begins at lights out." : "Purple: fastest sector of the race so far. Green: personal best."}</p>
      </div>
      {!snapshot.hasGaps && !snapshot.beforeStart && <p className="note">No gap data for this moment.</p>}
      <RaceTable view={view} rows={rows} snapshot={snapshot} selected={selected} onSelect={onSelect} />
      {snapshot.classification && snapshot.classification.length > 0 && <ClassificationNote classification={snapshot.classification} view={view} />}
      {snapshot.trend && <GapChart view={view} trend={snapshot.trend} snapshot={snapshot} />}
    </section>
  );
}
