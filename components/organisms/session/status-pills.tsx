import type { Snapshot } from "@/lib/dashboard/model";
import { lapPillText } from "@/lib/dashboard/labels";
import type { JumpTarget } from "@/lib/replay/timeline";
import type { Session } from "@/lib/openf1/types";
import type { SessionKind } from "@/lib/session/types";
import { LiveDot } from "@/components/atoms/live-dot";
import { Pill, pillClass } from "@/components/atoms/pill";
import { WatchLiveButton } from "./watch-live-button";
import styles from "./status-pills.module.css";

/** Beside the session's name: live or finished (or a link to watch live), the lap or phase, and the flags out now. */
export function StatusPills({ session, kind, live, finished, snapshot, totalLaps, target }: { session: Session; kind: SessionKind; live: boolean; finished: boolean; snapshot: Snapshot; totalLaps: number | null; target: JumpTarget | undefined }) {
  return (
    <div className={styles.pills} aria-live="polite">
      {finished ? <Pill>Finished</Pill> : live ? <span className={pillClass("live")}><LiveDot />Live</span> : <WatchLiveButton session={session} />}
      {kind === "race" ? <span className={pillClass()} title={live && totalLaps ? "The planned distance, from the last race at this circuit" : undefined}>{lapPillText({ beforeStart: snapshot.beforeStart, start: snapshot.start, time: snapshot.t, lap: snapshot.lap, live, totalLaps })}</span> : target && <Pill>{target.label}</Pill>}
      {snapshot.flags.map((flag) => <span key={flag.sector} className={pillClass("flag")}>{flag.flag} · Marshal sector {flag.sector}</span>)}
      {snapshot.safetyCar && <span className={pillClass("flag")}>{snapshot.safetyCar.kind === "VSC" ? "Virtual safety car" : "Safety car"}</span>}
      {snapshot.red && <Pill tone="red">Red flag · session stopped</Pill>}
      {!snapshot.flags.length && !snapshot.safetyCar && !snapshot.red && <Pill tone="clear">Track clear</Pill>}
    </div>
  );
}
