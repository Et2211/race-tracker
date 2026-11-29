import type { TeamUndercuts } from "@/lib/season/undercut";
import { tallyText } from "@/lib/season/undercut-words";
import { teamHref } from "@/lib/season/links";
import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./undercut-team-table.module.css";

/** Each team's undercuts and overcuts, credited to the car that was behind and tried it. */
export function UndercutTeamTable({ teams, year }: { teams: TeamUndercuts[]; year: number }) {
  return (
    <ScrollRegion label="Undercuts by team">
      <table className="timing">
        <caption className="sr-only">Undercuts and overcuts by team, {year}: how many worked of those tried</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Team</th>
            <th scope="col">Undercuts</th>
            <th scope="col">Overcuts</th>
          </tr>
        </thead>
        <tbody>
          {teams.map((team) => (
            <tr key={team.team}>
              <th scope="row" className="left">
                <span className={styles.team}>
                  <TeamBar colour={team.colour} height={14} />
                  <PlainLink href={teamHref(year, team.team)}>{team.team}</PlainLink>
                </span>
              </th>
              <td className="num">{tallyText(team.undercut)}</td>
              <td className="num">{tallyText(team.overcut)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
