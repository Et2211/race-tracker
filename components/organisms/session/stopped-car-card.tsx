import type { StoppedCarView } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { TeamBar } from "@/components/atoms/team-bar";
import styles from "./stopped-car-card.module.css";

const ROLE: Record<StoppedCarView["role"], string> = { first: "STOPPED FIRST", stopped: "STOPPED", elsewhere: "STOPPED ELSEWHERE", contact: "POSSIBLE CONTACT", named: "NAMED BY RACE CONTROL" };

/** A car that may be involved: who, why (stopped first, contact…), and the evidence from its data. */
export function StoppedCarCard({ car, view }: { car: StoppedCarView; view: StaticView }) {
  const info = view.drivers[car.driver];
  return (
    <div className={styles.car}>
      <div className={styles.carHead}>
        <TeamBar colour={info?.colour ?? "transparent"} />
        <div className={styles.who}>
          <span className="code">#{car.driver} {info?.code}</span> <span className="name">{info?.name}</span>
        </div>
        <span className={car.role === "first" || car.role === "stopped" ? styles.tagline : `${styles.tagline} ${styles.taglineOther}`}>{ROLE[car.role]}</span>
      </div>
      {car.evidence.map((line) => <div key={line} className={styles.evidence}>{line}</div>)}
    </div>
  );
}
