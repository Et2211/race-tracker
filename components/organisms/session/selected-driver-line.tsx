import type { Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { SessionMeta } from "@/lib/session/types";
import styles from "./selected-driver-line.module.css";

/** "#12 ANT · Antonelli · Quali P3 · Race P2 · +1.4 s to leader · Driver focus ↓" */
export function SelectedDriverLine({ meta, view, snapshot, driver, prefix }: { meta: SessionMeta; view: StaticView; snapshot: Snapshot; driver: number; prefix: string }) {
  const info = view.drivers[driver];
  const racePlace = snapshot.race?.find((row) => row.driver === driver);
  const finalQualifying = meta.qualifying?.results ?? (meta.kind === "qualifying" ? meta.results : []);
  const qualifyingPlace = finalQualifying.find((result) => result.driver_number === driver)?.position ?? null;
  return (
    <div className={`muted ${styles.line}`}>
      <strong className={styles.name}>#{info.number} {info.code} · {info.name}</strong>
      {qualifyingPlace ? ` · ${prefix === "SQ" ? "Sprint quali" : "Quali"} P${qualifyingPlace}` : ""}
      {racePlace && ` · Race P${racePlace.position}`}
      {racePlace?.position === 1 ? " · leading" : racePlace?.gap?.kind === "time" ? ` · +${racePlace.gap.seconds.toFixed(1)} s to leader` : ""}
      {" · "}<a href="#driver-focus" className="inline-link" data-keeps-selection>Driver focus ↓</a>
    </div>
  );
}
