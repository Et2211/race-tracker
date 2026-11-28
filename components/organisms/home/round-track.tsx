import { cx } from "@/lib/class-names";
import type { HomeMeeting } from "@/lib/home/data";
import { SHAPE_VIEWBOX } from "@/lib/session/summary";
import styles from "./round-track.module.css";

/** The circuit's outline (brighter for the next round, faint for a cancelled one), or an empty box where there is none yet. */
export function RoundTrack({ meeting, isNext }: { meeting: HomeMeeting; isNext: boolean }) {
  if (!meeting.shape) return <div className={cx(styles.track, styles.placeholder)} aria-hidden="true" />;
  return (
    <div className={styles.figure}>
      <svg className={cx(styles.track, isNext && styles.next, meeting.cancelled && styles.cancelled)} viewBox={SHAPE_VIEWBOX} aria-hidden="true"><path d={meeting.shape.path} /></svg>
    </div>
  );
}
