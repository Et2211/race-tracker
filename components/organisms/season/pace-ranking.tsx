import { Swatch } from "@/components/atoms/swatch";
import { gapPct, type CarPace } from "@/lib/season/car-pace";
import styles from "./pace-ranking.module.css";

/** Each team's typical gap, fastest first: the season in one list. */
export function PaceRanking({ pace }: { pace: CarPace }) {
  const max = Math.max(...pace.teams.map((team) => team.median ?? 0), 0.01);
  return (
    <ol className={styles.ranking} aria-label="Typical gap to the fastest car, fastest team first">
      {pace.teams.map((team) => (
        <li key={team.team}>
          <span className={styles.name}>
            <Swatch colour={team.colour} />
            {team.team}
          </span>
          <span className={styles.bar} aria-hidden="true">
            <span style={{ width: `${((team.median ?? 0) / max) * 100}%` }} />
          </span>
          <span className={`num ${styles.value}`}>{team.median === null ? "–" : team.median === 0 ? "fastest" : gapPct(team.median)}</span>
          <span className={`muted ${styles.extra}`}>{team.fastest ? `fastest ${team.fastest}×` : ""}</span>
        </li>
      ))}
    </ol>
  );
}
