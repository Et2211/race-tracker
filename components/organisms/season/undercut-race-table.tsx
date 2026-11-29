import type { SeasonUndercuts } from "@/lib/season/undercut";
import { gainedText, tallyText } from "@/lib/season/undercut-words";
import { raceHref } from "@/lib/season/links";
import { PlainLink } from "@/components/atoms/plain-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./undercut-race-table.module.css";

/** Undercuts and overcuts race by race: how many worked, and what stopping first gained; a race opens its page. */
export function UndercutRaceTable({ undercuts, year }: { undercuts: SeasonUndercuts; year: number }) {
  return (
    <ScrollRegion label="Undercuts by race">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Undercuts and overcuts by race, {year}: how many worked of those tried, and the time the first car to stop typically gained</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Race</th>
            <th scope="col" title="Worked, of those tried">Undercuts</th>
            <th scope="col" title="Worked, of those tried">Overcuts</th>
            <th scope="col" title="Time the first car to stop typically gained on the other">Stopping first</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className="left">Season</th>
            <td className="num strong">{tallyText(undercuts.undercut)}</td>
            <td className="num strong">{tallyText(undercuts.overcut)}</td>
            <td className="num strong">{gainedText(undercuts.gained)}</td>
          </tr>
          {undercuts.races.map((race) => (
            <tr key={race.round}>
              <th scope="row" className="left"><PlainLink href={raceHref(year, race.round)}>R{race.round} {race.label}</PlainLink></th>
              <td className="num">{tallyText(race.undercut)}</td>
              <td className="num">{tallyText(race.overcut)}</td>
              <td className="num">{gainedText(race.gained)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
