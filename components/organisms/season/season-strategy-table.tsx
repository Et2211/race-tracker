import type { SeasonStrategy } from "@/lib/season/strategy";
import { raceHref } from "@/lib/season/links";
import { compoundName } from "@/lib/driver/tyres";
import { stintLengthsText, stintLengthsTitle } from "@/lib/season/strategy-words";
import { PlainLink } from "@/components/atoms/plain-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./season-strategy-table.module.css";

/** Each race's strategies in a row: the winner's, the most common, and the typical stops; a race opens its strategy chart. */
export function SeasonStrategyTable({ strategy, year }: { strategy: SeasonStrategy; year: number }) {
  if (!strategy.rounds.length) return <p className="note">Tyre strategies start once a race of {year} is stored.</p>;
  return (
    <ScrollRegion label="Tyre strategy by race">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Tyre strategy by race, {year}: the winner&apos;s strategy, the most common one, the typical number of stops, the typical stint on each compound, and stints started on used sets</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Race</th>
            <th scope="col" className="left">Winner</th>
            <th scope="col" className="left">Most common</th>
            <th scope="col" title="Pit stops, typically, among finishers">Stops</th>
            <th scope="col" className="left" title="Typical stint on each compound, laps; a retirement's last stint is left out">Stint laps</th>
            <th scope="col" title="Stints started on a set that had already done laps (often in qualifying), of every stint">Used sets</th>
          </tr>
        </thead>
        <tbody>
          {strategy.rounds.map((race) => (
            <tr key={race.round}>
              <th scope="row" className="left">
                <PlainLink href={raceHref(year, race.round)}>R{race.round} {race.label}</PlainLink>
              </th>
              <td className="left">{race.winner ? `${race.winner.code} · ${race.winner.strategy}` : "–"}</td>
              <td className="left">{race.common ? `${race.common.strategy} (${race.common.count} of ${race.common.of})` : "–"}</td>
              <td className="num">{race.stops === null ? "–" : Number.isInteger(race.stops) ? race.stops : race.stops.toFixed(1)}</td>
              <td className="left" title={stintLengthsTitle(race.stintLengths, compoundName)}>{stintLengthsText(race.stintLengths)}</td>
              <td className="num">{race.usedSets.count} of {race.usedSets.of}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
