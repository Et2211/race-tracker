import type { BestStop, PitCrews } from "@/lib/season/pit-crews";
import { tenths } from "@/lib/season/pit-crews-words";
import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import { teamHref } from "@/lib/season/links";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./pit-crews-table.module.css";

const bestTitle = (best: BestStop | null) => (best ? `${best.code}, R${best.round} ${best.label}` : undefined);

/** Every team's pit stops: how many, typical and best stationary and pit lane times; quickest crew first. */
export function PitCrewsTable({ pitCrews, year }: { pitCrews: PitCrews; year: number }) {
  if (!pitCrews.teams.length) return <p className="note">Pit stops start once a race of {year} is stored.</p>;
  return (
    <ScrollRegion label="Pit stops by team">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Pit stops by team, {year}: stops, typical and best stationary time, and typical and best pit lane time</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Team</th>
            <th scope="col">Stops</th>
            <th scope="col" title="Median stationary time">Stationary</th>
            <th scope="col" title="Quickest stationary time">Best</th>
            <th scope="col" title="Stops with a stationary time">Timed</th>
            <th scope="col" title="Median time in the pit lane, entry to exit">Pit lane</th>
            <th scope="col" title="Quickest time in the pit lane">Best</th>
          </tr>
        </thead>
        <tbody>
          {pitCrews.teams.map((team) => (
            <tr key={team.team}>
              <th scope="row" className="left">
                <span className={styles.team}>
                  <TeamBar colour={team.colour} height={14} />
                  <PlainLink href={teamHref(year, team.team)}>{team.team}</PlainLink>
                </span>
              </th>
              <td className="num">{team.stops}</td>
              <td className="num strong">{tenths(team.stationary.median)}</td>
              <td className="num" title={bestTitle(team.stationary.best)}>{tenths(team.stationary.best?.seconds ?? null)}</td>
              <td className="num muted">{team.stationary.count} of {team.stops}</td>
              <td className="num">{tenths(team.lane.median)}</td>
              <td className="num" title={bestTitle(team.lane.best)}>{tenths(team.lane.best?.seconds ?? null)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
