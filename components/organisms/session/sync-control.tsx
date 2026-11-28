"use client";

import { useState } from "react";
import type { SyncPoint } from "@/lib/replay/sync";
import { buttonClass, buttonGroupClass } from "@/components/atoms/button";
import styles from "./sync-control.module.css";

type Props = {
  /** Live: the dashboard holds itself behind real time instead of jumping in a replay. */
  live?: boolean;
  points: SyncPoint[];
  /** The point the replay was last synced to, while it still is. */
  synced: SyncPoint | null;
  playing: boolean;
  onSync: (point: SyncPoint) => void;
  onNudge: (ms: number) => void;
};

/**
 * Lines the replay up with a recording of the broadcast playing in another window: pick a moment
 * you will see on the video, press Now as it happens, and the replay jumps there and plays at
 * normal speed alongside it.
 */
export function SyncControl({ live = false, points, synced, playing, onSync, onNudge }: Props) {
  const [choice, setChoice] = useState<string>(points[0]?.id ?? "");
  if (points.length === 0) return null;
  const point = points.find((point) => point.id === choice) ?? points[0];

  return (
    <details className={styles.sync}>
      <summary className={buttonClass("tab")}>{synced ? "Synced to video" : "Sync to video"}</summary>
      <div className={styles.body}>
        <p className="note">
          {live ? (
            <>
              Watching on TV or a stream? Pick a moment, press <strong>Now</strong> when you see it, and the dashboard stays in step with your video.
            </>
          ) : (
            <>
              Watching a recording? Pick a moment, press <strong>Now</strong> when you see it, and the replay plays in step with your video.
            </>
          )}
        </p>
        <div className={styles.row}>
          <label htmlFor="sync-point" className={`muted ${styles.label}`}>Moment</label>
          <select id="sync-point" className={buttonClass("picker")} value={point.id} onChange={(event) => setChoice(event.target.value)}>
            {points.map((point) => <option key={point.id} value={point.id}>{point.label}</option>)}
          </select>
          <button className={styles.now} onClick={() => onSync(point)}>Now</button>
        </div>
        {synced && (
          <div className={styles.row} role="group" aria-label="Fine-tune the sync">
            <span role="status" className={`muted ${styles.label}`}>
              Synced at {synced.short}
              {playing ? "." : ": paused. Press Play here when you resume the video."}
            </span>
            <span className={styles.nudge}>
              <span className={`muted ${styles.label}`}>{live ? "Dashboard" : "Replay"} ahead of the video?</span>
              <span className={buttonGroupClass}>
                <button className={buttonClass("seg")} onClick={() => onNudge(-5000)}>−5 s</button>
                <button className={buttonClass("seg")} onClick={() => onNudge(-500)}>−0.5 s</button>
              </span>
            </span>
            <span className={styles.nudge}>
              <span className={`muted ${styles.label}`}>Behind?</span>
              <span className={buttonGroupClass}>
                <button className={buttonClass("seg")} onClick={() => onNudge(500)}>+0.5 s</button>
                <button className={buttonClass("seg")} onClick={() => onNudge(5000)}>+5 s</button>
              </span>
            </span>
          </div>
        )}
      </div>
    </details>
  );
}
