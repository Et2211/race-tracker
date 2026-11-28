import { SPEEDS, type Speed } from "@/lib/replay/use-clock";
import { buttonClass, buttonGroupClass } from "@/components/atoms/button";

/** Play or pause, then the playback speeds (a replay only: pass `speed` as null live). Two direct children of the toolbar row. */
export function PlaybackControls({ playing, onPlaying, speed, onSpeed }: { playing: boolean; onPlaying: (playing: boolean) => void; speed: Speed | null; onSpeed: (speed: Speed) => void }) {
  return (
    <>
      <button className={buttonClass("tab")} onClick={() => onPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>{playing ? "Pause" : "Play"}</button>
      {speed !== null && (
        <div role="group" aria-label="Playback speed" className={buttonGroupClass}>
          {SPEEDS.map((option) => (
            <button key={option} className={buttonClass("seg")} aria-pressed={speed === option} onClick={() => onSpeed(option)}>{option}×</button>
          ))}
        </div>
      )}
    </>
  );
}
