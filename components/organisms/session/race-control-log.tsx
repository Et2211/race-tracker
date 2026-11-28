import type { Snapshot } from "@/lib/dashboard/model";
import { panelClass, smallHeading } from "@/components/atoms/panel";
import styles from "./race-control-log.module.css";

/** Race control's messages so far, newest first, coloured by what they mean. */
export function RaceControlLog({ log }: { log: Snapshot["log"] }) {
  return (
    <section className={panelClass(styles.panel)}>
      <div className="split">
        <h2 className={smallHeading} id="rc-title">Race control</h2>
        {log.length > 0 && <span className={`muted ${styles.count}`}>{log.length} message{log.length === 1 ? "" : "s"} · newest first · UTC</span>}
      </div>
      {log.length === 0 && <p className="note">No messages yet.</p>}
      <ul className={styles.log} tabIndex={0} aria-labelledby="rc-title">
        {log.map((entry) => (
          <li key={entry.id}>
            <span className={styles.when}>
              {entry.pre ? "Pre" : entry.lap ? `L${entry.lap}` : null}
              <time className={styles.time} dateTime={entry.iso}>{entry.time}</time>
            </span>
            <span className={styles[entry.tone]}>{entry.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
