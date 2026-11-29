"use client";

import { useEffect, useSyncExternalStore } from "react";
import { SHAPE_VIEWBOX } from "@/lib/session/summary";
import { loaderShape, randomShape, type LoaderShape } from "@/lib/track/loader-shapes";
import styles from "./track-loader.module.css";

// A random circuit, picked in the browser (the server's copy draws none, so the two never
// disagree). Each loader shown gets a new one, never the circuit the last loader drew; it stays put
// while that loader is up.
let picked: LoaderShape | null = null;
let lastShown: number | null = null;
const pickRandom = () => (picked ??= randomShape(lastShown));
const forgetPick = () => {
  if (picked) lastShown = picked.circuitKey;
  picked = null;
};
const noSubscription = () => () => {};
const none = () => null;

/**
 * A circuit for a wait. With `progress` (0 to 1, from something that can count, such as the
 * parts of a download) the track fills in that far; without, a car laps it, which says that
 * something is happening without guessing how much. Draws `circuitKey`'s circuit, or a random one
 * (`random`, on by default) where the page isn't about a circuit, or none at all while the right
 * one is still being found.
 */
export function TrackLoader({ circuitKey = null, random = true, progress = null, label, size = "large" }: {
  circuitKey?: number | null;
  random?: boolean;
  progress?: number | null;
  /** Says what is loading, for screen readers, and shown beneath a large loader. */
  label: string;
  size?: "large" | "small";
}) {
  const known = loaderShape(circuitKey);
  const randomPick = useSyncExternalStore(noSubscription, pickRandom, none);
  useEffect(() => forgetPick, []);
  const shape = known ?? (random ? randomPick : null);
  const percent = progress === null ? null : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div
      className={`${styles.loader} ${styles[size]}`}
      data-circuit={shape?.name}
      role="progressbar"
      aria-label={label}
      aria-valuemin={percent === null ? undefined : 0}
      aria-valuemax={percent === null ? undefined : 100}
      aria-valuenow={percent ?? undefined}
    >
      <svg className={styles.map} viewBox={SHAPE_VIEWBOX} aria-hidden="true">
        {shape && (
          <>
            <path d={shape.path} className={styles.track} />
            {percent === null ? (
              <>
                <path d={shape.path} pathLength={100} className={styles.trail} />
                <path d={shape.path} pathLength={100} className={styles.car} />
              </>
            ) : (
              <path d={shape.path} pathLength={100} className={styles.fill} style={{ strokeDasharray: `${percent} 100` }} />
            )}
            <circle cx={shape.startX} cy={shape.startY} r={size === "large" ? 9 : 24} className={styles.start} />
          </>
        )}
      </svg>
      {size === "large" && <p className="note">{label}</p>}
    </div>
  );
}
