import { Swatch } from "@/components/atoms/swatch";
import { gapPct, type CarPace } from "@/lib/season/car-pace";
import styles from "./pace-ranking.module.css";

/** Each team's typical gap, fastest first: the season in one list. */
export function PaceRanking({ pace }: { pace: CarPace }) {
  const max = Math.max(...pace.teams.map((t) => t.median ?? 0), 0.01);
  return (
    <ol className={styles.ranking} aria-label="Typical gap to the fastest car, fastest team first">
      {pace.teams.map((t) => (
        <li key={t.team}>
          <span className={styles.name}>
            <Swatch colour={t.colour} />
            {t.team}
          </span>
          <span className={styles.bar} aria-hidden="true">
            <span style={{ width: `${((t.median ?? 0) / max) * 100}%` }} />
          </span>
          <span className={`num ${styles.value}`}>{t.median === null ? "–" : t.median === 0 ? "fastest" : gapPct(t.median)}</span>
          <span className={`muted ${styles.extra}`}>{t.fastest ? `fastest ${t.fastest}×` : ""}</span>
        </li>
      ))}
    </ol>
  );
}
