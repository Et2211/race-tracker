import type { Snapshot } from "@/lib/dashboard/model";
import type { JumpTarget } from "@/lib/replay/timeline";
import type { SessionMeta } from "@/lib/session/types";
import { formatClock } from "@/lib/timing/format";
import styles from "./clock-label.module.css";

/** "Replay lap 12 / 57 · 13:12:27 UTC" (no total while live): where the replay is, for sighted users (the scrubber says it to screen readers). */
export function ClockLabel({ live, meta, snapshot, totalLaps, target, time }: { live: boolean; meta: SessionMeta; snapshot: Snapshot; totalLaps: number | null; target: JumpTarget | undefined; time: number }) {
  return (
    <span className={styles.label} aria-hidden="true" data-clock-label="">
      {live ? "Live " : "Replay "}
      {meta.kind === "race" ? (!snapshot.beforeStart ? <>lap <strong>{snapshot.lap}</strong>{totalLaps ? <> / {totalLaps}</> : null}</> : <strong>before the start</strong>) : meta.kind === "practice" ? <strong>{meta.session.session_name}</strong> : <strong>{target?.label ?? "before the start"}</strong>}
      <span className="muted"> · {formatClock(time)} UTC</span>
    </span>
  );
}
