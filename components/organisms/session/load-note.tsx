import type { SessionLoader } from "@/lib/replay/session-loader";
import type { SessionMeta } from "@/lib/session/types";
import { formatClock } from "@/lib/timing/format";
import { buttonClass } from "@/components/atoms/button";
import styles from "./load-note.module.css";

/** How much car data has loaded, a retry when a download failed, and offline, the recorded windows to jump to. */
export function LoadNote({ meta, live, progress, onRetry, onSeek }: { meta: SessionMeta; live: boolean; progress: SessionLoader["progress"]; onRetry: () => void; onSeek: (time: number) => void }) {
  return (
    <div className={`muted ${styles.note}`}>
      {!live && <>Car data {progress.ready} of {progress.total} parts loaded</>}
      {meta.source === "fixtures" ? " (only short recorded windows exist in offline mode)" : ""}
      {progress.failed > 0 && (
        <> · <span role="alert" className={styles.error}>download failed: {progress.error}</span> <button className={buttonClass("seg-small")} onClick={onRetry}>Retry</button></>
      )}
      {meta.source === "fixtures" && meta.windows.length > 0 && (
        <> · Recorded windows: {meta.windows.map((window) => (
          <button key={window.index} className={buttonClass("seg-small")} onClick={() => onSeek(window.from + 15_000)}>{formatClock(window.from)}</button>
        ))}</>
      )}
    </div>
  );
}
