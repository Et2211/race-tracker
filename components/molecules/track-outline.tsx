import type { CircuitShape } from "@/lib/session/summary";
import { SHAPE_VIEWBOX } from "@/lib/session/summary";
import styles from "./track-outline.module.css";

/** A circuit drawn large, glowing red, with its start line marked. */
export function TrackOutline({ shape, circuit }: { shape: CircuitShape; circuit: string }) {
  return (
    <svg className={styles.track} viewBox={SHAPE_VIEWBOX} role="img" aria-label={`Outline of ${circuit}`}>
      <path d={shape.path} className={styles.glow} />
      <path d={shape.path} className={styles.line} />
      <circle cx={shape.startX} cy={shape.startY} r={9} className={styles.start} />
    </svg>
  );
}
