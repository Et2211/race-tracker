import type { TeamStewards } from "@/lib/season/stewards";
import { TeamBar } from "@/components/atoms/team-bar";
import { MiniTable } from "@/components/molecules/mini-table";
import styles from "./stewards-team-table.module.css";

/** Each team's drivers added up. */
export function StewardsTeamTable({ teams }: { teams: TeamStewards[] }) {
  return (
    <MiniTable caption="Stewards' record by team">
      <thead>
        <tr>
          <th scope="col" className="left">Team</th>
          <th scope="col">Incidents</th>
          <th scope="col">Penalties</th>
          <th scope="col">Deleted laps</th>
        </tr>
      </thead>
      <tbody>
        {teams.map((team) => (
          <tr key={team.team}>
            <th scope="row" className="left">
              <span className={styles.team}>
                <TeamBar colour={team.colour} height={12} />
                {team.team}
              </span>
            </th>
            <td className="num">{team.incidents}</td>
            <td className="num">{team.penalties}</td>
            <td className="num">{team.deletedLaps.qualifying + team.deletedLaps.race}</td>
          </tr>
        ))}
      </tbody>
    </MiniTable>
  );
}
