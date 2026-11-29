import type { Pairing } from "@/lib/season/head-to-head";
import { paceCellText, qualifyingResultText, raceResultText } from "@/lib/season/head-to-head-words";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import { PlainLink } from "@/components/atoms/plain-link";
import { raceHref } from "@/lib/season/links";
import styles from "./pairing-rounds.module.css";

/** Every round the pair raced together: who was ahead in qualifying and the race, and by how much; a raced round opens the race. */
export function PairingRounds({ pairing, year }: { pairing: Pairing; year: number }) {
  const rounds = [...new Set([...pairing.qualifying, ...pairing.race].map((duel) => duel.round))].sort((first, second) => first - second);
  const label = `${pairing.team}, ${pairing.drivers[0].code} and ${pairing.drivers[1].code}, round by round`;
  return (
    <ChartTable summary="Round by round" label={label}>
      <table className="timing">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Round</th>
            <th scope="col" className="left">Qualifying</th>
            <th scope="col" className="left">Race</th>
            <th scope="col">Pace a lap</th>
          </tr>
        </thead>
        <tbody>
          {rounds.map((round) => {
            const qualifying = pairing.qualifying.find((duel) => duel.round === round);
            const race = pairing.race.find((duel) => duel.round === round);
            return (
              <tr key={round}>
                <th scope="row" className="left" title={(qualifying ?? race)!.label}>{race ? <PlainLink href={raceHref(year, round)}>R{round}</PlainLink> : <>R{round}</>}</th>
                <td className={`left ${styles.cell}`}>{qualifying ? qualifyingResultText(pairing.drivers, qualifying) : "–"}</td>
                <td className={`left ${styles.cell}`}>{race ? raceResultText(pairing.drivers, race) : "–"}</td>
                <td className={styles.cell} title={race ? `${race.sharedLaps} laps compared` : undefined}>{race ? paceCellText(pairing.drivers, race.paceGap) : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ChartTable>
  );
}
