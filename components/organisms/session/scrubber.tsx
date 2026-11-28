import { scrubTrack } from "@/lib/replay/scrub-track";
import styles from "./scrubber.module.css";

/** The session's timeline, a second a step; its track shows what has played and how much car data has loaded. */
export function Scrubber({ loadedRanges, start, end, time, onSeek, valueText }: { loadedRanges: [number, number][]; start: number; end: number; time: number; onSeek: (time: number) => void; valueText: string }) {
  return (
    <input
      className={styles.scrubber}
      style={{ "--scrub-bg": scrubTrack(loadedRanges, start, end, time) } as React.CSSProperties}
      type="range"
      aria-label="Session time"
      min={0}
      max={Math.max(0, Math.round((end - start) / 1000))}
      step={1}
      value={Math.round((time - start) / 1000)}
      onChange={(event) => onSeek(start + Number(event.target.value) * 1000)}
      aria-valuetext={valueText}
    />
  );
}
