import type { Pairing } from "@/lib/season/head-to-head";
import { paceGapText, qualifyingGapText } from "@/lib/season/head-to-head-words";
import { TeamBar } from "@/components/atoms/team-bar";
import { ScoreBar } from "@/components/molecules/score-bar";
import { PairingRounds } from "./pairing-rounds";
import styles from "./pairing-card.module.css";

/** Two teammates' season: how often each came out ahead in qualifying and in the race, the typical gaps, and every round. */
export function PairingCard({ pairing, year }: { pairing: Pairing; year: number }) {
  const [first, second] = pairing.drivers;
  const spoken = (what: string, [firstScore, secondScore]: [number, number]) => `${what}: ${first.code} ahead ${firstScore}, ${second.code} ahead ${secondScore}`;
  return (
    <article className={styles.card} data-pairing="" aria-labelledby={`pairing-${first.number}-${second.number}`}>
      <header className={styles.head}>
        <TeamBar colour={pairing.colour} height={16} />
        <h3 id={`pairing-${first.number}-${second.number}`}>{pairing.team}: {first.code} and {second.code}</h3>
      </header>
      <div className={styles.drivers} aria-hidden="true">
        <span className={styles.codes}>
          <span>{first.code}</span>
          <span>{second.code}</span>
        </span>
      </div>
      <dl className={styles.rows}>
        <dt>Qualifying</dt>
        {pairing.qualifying.length ? (
          <>
            <dd><ScoreBar first={pairing.score.qualifying[0]} second={pairing.score.qualifying[1]} colour={pairing.colour} spoken={spoken("Qualifying", pairing.score.qualifying)} /></dd>
            <dd className={styles.typical}>Typically {qualifyingGapText(pairing.drivers, pairing.qualifyingGap, pairing.qualifyingGapPct)}</dd>
          </>
        ) : (
          <dd className={styles.none}>Didn&apos;t qualify together</dd>
        )}
        <dt>Race</dt>
        {pairing.race.length ? (
          <>
            <dd><ScoreBar first={pairing.score.race[0]} second={pairing.score.race[1]} colour={pairing.colour} spoken={spoken("Race", pairing.score.race)} /></dd>
            <dd className={styles.typical}>Pace: typically {paceGapText(pairing.drivers, pairing.paceGap)}</dd>
          </>
        ) : (
          <dd className={styles.none}>Didn&apos;t race together</dd>
        )}
      </dl>
      <PairingRounds pairing={pairing} year={year} />
    </article>
  );
}
