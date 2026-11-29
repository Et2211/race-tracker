import { Swatch } from "@/components/atoms/swatch";
import { gapPct } from "@/lib/season/car-pace";
import type { PaceSeries } from "@/lib/season/pace-series";
import styles from "./pace-ranking.module.css";

/** Each team's (or driver's) typical gap, fastest first: the season in one list. */
export function PaceRanking({ lines, label }: { lines: PaceSeries[]; /** What the list is, for screen readers. */ label: string }) {
  const max = Math.max(...lines.map((line) => line.median ?? 0), 0.01);
  return (
    <ol className={styles.ranking} aria-label={label}>
      {lines.map((line) => (
        <li key={line.id}>
          <span className={styles.name}>
            <Swatch colour={line.colour} />
            {line.label}
          </span>
          <span className={styles.bar} aria-hidden="true">
            <span style={{ width: `${((line.median ?? 0) / max) * 100}%` }} />
          </span>
          <span className={`num ${styles.value}`}>{line.median === null ? "–" : line.median === 0 ? "fastest" : gapPct(line.median)}</span>
          <span className={`muted ${styles.extra}`}>{line.fastest ? `fastest ${line.fastest}×` : ""}</span>
        </li>
      ))}
    </ol>
  );
}
