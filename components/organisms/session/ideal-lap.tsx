import type { QualifyingView } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { formatLapTime, formatSector } from "@/lib/timing/format";
import styles from "./ideal-lap.module.css";

/** The ideal lap: the session's best three sectors added up, with who set each. */
export function IdealLap({ ideal, view }: { ideal: NonNullable<QualifyingView["ideal"]>; view: StaticView }) {
  return (
    <div className={`inset ${styles.ideal}`}>
      <div>
        <div className="hd">Ideal lap · whole session</div>
        <div className={styles.total}>{formatLapTime(ideal.total)}</div>
      </div>
      <div className={styles.parts}>
        {ideal.sectors.map((sector, index) => <span key={index}><b>{formatSector(sector.time)}</b> S{index + 1} · {view.drivers[sector.driver]?.code}</span>)}
      </div>
    </div>
  );
}
