import type { CarDot, Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { SessionLoader } from "@/lib/replay/session-loader";
import type { SessionMeta } from "@/lib/session/types";
import { panelClass } from "@/components/atoms/panel";
import { MapLegend } from "./map-legend";
import { SelectedDriverLine } from "./selected-driver-line";
import { TrackMap } from "./track-map";
import styles from "./track-map-panel.module.css";

/** The track map panel: the selected driver above the map, then why cars may be missing, then the key. */
export function TrackMapPanel({ meta, view, snapshot, cars, selected, onSelect, prefix, progress }: {
  meta: SessionMeta;
  view: StaticView;
  snapshot: Snapshot;
  cars: CarDot[];
  selected: number | null;
  onSelect: (driver: number) => void;
  prefix: string;
  progress: SessionLoader["progress"];
}) {
  return (
    <section className={panelClass(styles.panel)}>
      <div className="split">
        <h2>Track map</h2>
        {selected !== null && view.drivers[selected] && <SelectedDriverLine meta={meta} view={view} snapshot={snapshot} driver={selected} prefix={prefix} />}
      </div>
      {view.map ? (
        <TrackMap view={view} map={view.map} circuit={meta.session.circuit_short_name} snapshot={snapshot} cars={cars} selected={selected} onSelect={onSelect} />
      ) : (
        <p className="note">No track map for this session.</p>
      )}
      {!snapshot.positionsAvailable && (
        <p className="note" role="status">
          {snapshot.telemetryLoaded
            ? "No car positions for this moment."
            : meta.source === "fixtures"
              ? "No car positions were recorded for this moment."
              : progress.failed > 0
                ? "Car positions for this moment could not be downloaded."
                : "Car positions for this moment are still downloading."}
        </p>
      )}
      <MapLegend />
    </section>
  );
}
