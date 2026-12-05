import type { RedFlagView } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { AlertTitle } from "@/components/molecules/alert-title";
import { Badge } from "@/components/atoms/badge";
import { Chip } from "@/components/atoms/chip";
import styles from "./flag-card.module.css";
import { NoCar } from "./no-car";
import { StoppedCarCard } from "./stopped-car-card";

/** A red flag: since when, and which cars stopped on track just before it, with how sure that is. */
export function RedFlagCard({ red, view }: { red: RedFlagView; view: StaticView }) {
  return (
    <>
      <div className={`split ${styles.head}`}>
        <Badge tone="red">RED FLAG</Badge>
        <span className={`muted ${styles.raised}`}>Raised {red.raisedAt} UTC</span>
      </div>
      <AlertTitle>Session stopped</AlertTitle>
      <div className={styles.involved}>
        <div className="hd">Possible cause</div>
        {!red.inferred ? (
          <NoCar verdict="Not checked yet" why={red.confidenceNote} />
        ) : red.stopped.length === 0 ? (
          <NoCar verdict="No stopped car found" why={red.confidenceNote} />
        ) : (
          red.stopped.map((car) => <StoppedCarCard key={car.driver} car={car} view={view} />)
        )}
        <div className={styles.confidence}>
          {red.inferred && <Chip tone={red.confidence === "none" ? "plain" : red.confidence}>CONFIDENCE: {red.confidence.toUpperCase()}</Chip>}
          {red.stopped.length > 0 && <span className={`note ${styles.confidenceNote}`}>{red.confidenceNote}</span>}
        </div>
      </div>
      <p className="note">Estimated from car data, not from the stewards. Says who stopped, not who was at fault.</p>
    </>
  );
}
