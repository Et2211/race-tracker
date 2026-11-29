import type { SessionLoader } from "@/lib/replay/session-loader";
import type { SessionMeta } from "@/lib/session/types";
import { formatClock } from "@/lib/timing/format";
import { buttonClass } from "@/components/atoms/button";
import { TrackLoader } from "@/components/molecules/track-loader";
import { loaderShape } from "@/lib/track/loader-shapes";
import styles from "./load-note.module.css";

/**
 * How much car data has loaded (the circuit filling as the parts arrive), a retry when a download
 * failed, and offline, the recorded windows to jump to.
 */
export function LoadNote({ meta, live, progress, onRetry, onSeek }: { meta: SessionMeta; live: boolean; progress: SessionLoader["progress"]; onRetry: () => void; onSeek: (time: number) => void }) {
  const carData = `Car data ${progress.ready} of ${progress.total} parts loaded`;
  const filling = loaderShape(meta.session.circuit_key) !== null && progress.total > 0;
  return (
    <div className={`muted ${styles.note}`}>
      {!live &&
        (filling ? (
          // One item with its circuit, so on a narrow screen the circuit stays at the start of the text.
          <span>
            <TrackLoader size="small" circuitKey={meta.session.circuit_key} random={false} progress={progress.ready / progress.total} label="Car data loaded" /> {carData}
          </span>
        ) : (
          carData
        ))}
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
