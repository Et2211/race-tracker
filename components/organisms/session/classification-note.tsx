import type { Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import styles from "./classification-note.module.css";

/** Where the official result differs from the order on track (penalties after the flag, cars not classified). */
export function ClassificationNote({ classification, view }: { classification: NonNullable<Snapshot["classification"]>; view: StaticView }) {
  return (
    <div className="inset" role="note">
      <div className="hd">Official result differs from the order on track</div>
      <ul className={`note ${styles.list}`}>
        {classification.map((entry) => (
          <li key={entry.driver}>
            {view.drivers[entry.driver]?.code ?? `#${entry.driver}`}: {entry.official ? `classified P${entry.official}` : "not classified"}
            {entry.onTrack ? `, P${entry.onTrack} on track` : ""}
            {entry.status ? ` (${entry.status.toLowerCase()})` : ""}
          </li>
        ))}
      </ul>
      <p className={`note ${styles.after}`}>Includes penalties applied after the flag.</p>
    </div>
  );
}
