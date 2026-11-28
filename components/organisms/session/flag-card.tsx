import type { FlagView } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { AlertTitle } from "@/components/molecules/alert-title";
import { Badge } from "@/components/atoms/badge";
import { Chip } from "@/components/atoms/chip";
import styles from "./flag-card.module.css";
import { NoCar } from "./no-car";
import { StoppedCarCard } from "./stopped-car-card";

const sectorList = (flag: FlagView) => (flag.alsoSectors.length ? `Also shown in sector ${flag.alsoSectors.join(", ")}.` : "");

/** A yellow flag: where, since when, and which cars may be involved, with how sure that is. */
export function FlagCard({ flag, view }: { flag: FlagView; view: StaticView }) {
  return (
    <>
      <div className={`split ${styles.head}`}>
        <Badge>{flag.flag}</Badge>
        <span className={`muted ${styles.raised}`}>Raised {flag.raisedAt} UTC{flag.lap ? ` · Lap ${flag.lap}${view.totalLaps ? ` / ${view.totalLaps}` : ""}` : ""}</span>
      </div>
      <div>
        <AlertTitle>Marshal sector {flag.sector}</AlertTitle>
        {(!flag.placement.known || flag.alsoSectors.length > 0) && (
          <p className={`note ${styles.sub}`}>
            {[flag.placement.known ? "" : "Not shown on the map.", sectorList(flag)].filter(Boolean).join(" ")}
          </p>
        )}
        {flag.staleMinutes !== null && (
          <p className={`note ${styles.stale}`}>No all-clear for {flag.staleMinutes} minutes: this flag may already be over.</p>
        )}
      </div>
      <div className={styles.involved}>
        <div className="hd">Possibly involved</div>
        {!flag.inferred ? (
          <NoCar verdict="Not checked yet" why={flag.confidenceNote} />
        ) : flag.stopped.length === 0 ? (
          <NoCar verdict="No stopped car found" why={flag.confidenceNote} />
        ) : (
          flag.stopped.map((car) => <StoppedCarCard key={car.driver} car={car} view={view} />)
        )}
        <div className={styles.confidence}>
          {flag.inferred && <Chip tone={flag.confidence === "none" ? "plain" : flag.confidence}>CONFIDENCE: {flag.confidence.toUpperCase()}</Chip>}
          {flag.stopped.length > 0 && <span className={`note ${styles.confidenceNote}`}>{flag.confidenceNote}</span>}
        </div>
      </div>
      <p className="note">Estimated from car data, not from the stewards. Says who stopped, not who was at fault.</p>
    </>
  );
}
