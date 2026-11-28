import type { FlagView, StoppedCarView } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { AlertTitle } from "@/components/molecules/alert-box";
import { Badge } from "@/components/atoms/badge";
import { Chip } from "@/components/atoms/chip";
import { TeamBar } from "@/components/atoms/team-bar";
import styles from "./flag-card.module.css";

const sectorList = (f: FlagView) => (f.alsoSectors.length ? `Also shown in sector ${f.alsoSectors.join(", ")}.` : "");

const ROLE: Record<StoppedCarView["role"], string> = { first: "STOPPED FIRST", stopped: "STOPPED", elsewhere: "STOPPED ELSEWHERE", contact: "POSSIBLE CONTACT", named: "NAMED BY RACE CONTROL" };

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

function NoCar({ verdict, why }: { verdict: string; why: string }) {
  return (
    <div className="inset">
      <div className={styles.verdict}>{verdict}</div>
      <div className={`muted ${styles.why}`}>{why}</div>
    </div>
  );
}

/** A car that may be involved: who, why (stopped first, contact…), and the evidence from its data. */
function StoppedCarCard({ car, view }: { car: StoppedCarView; view: StaticView }) {
  const d = view.drivers[car.driver];
  return (
    <div className={styles.car}>
      <div className={styles.carHead}>
        <TeamBar colour={d?.colour ?? "transparent"} />
        <div className={styles.who}>
          <span className="code">#{car.driver} {d?.code}</span> <span className="name">{d?.name}</span>
        </div>
        <span className={car.role === "first" || car.role === "stopped" ? styles.tagline : `${styles.tagline} ${styles.taglineOther}`}>{ROLE[car.role]}</span>
      </div>
      {car.evidence.map((line) => <div key={line} className={styles.evidence}>{line}</div>)}
    </div>
  );
}
