import type { TeamWear } from "@/lib/season/tyre-wear";
import { signedThousandths } from "@/lib/season/tyre-wear-words";
import { teamHref } from "@/lib/season/links";
import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./wear-team-table.module.css";

/** Below this spread (seconds a lap) between the best and worst team, the order is within the noise. */
const CLOSE = 0.02;

/** Each team's stints against the field's on the same compound in the same race: kindest to their tyres first. */
export function WearTeamTable({ teams, year }: { teams: TeamWear[]; year: number }) {
  const spread = teams.length > 1 ? teams.at(-1)!.vsField - teams[0].vsField : null;
  return (
    <>
      {spread !== null && spread < CLOSE ? (
        <p className="note">Every team is within {signedThousandths(spread).replace("+", "")} a lap of the others: too close to call from lap times alone, so read the order loosely.</p>
      ) : null}
      <ScrollRegion label="Tyre wear by team">
        <table className="timing">
          <caption className="sr-only">Tyre wear by team, {year}: seconds a lap against the field on the same compound in the same race; negative lasted better</caption>
          <thead>
            <tr>
              <th scope="col" className="left">Team</th>
              <th scope="col" title="Seconds a lap against the field's typical stint; negative: lap times rose more slowly">Against the field</th>
              <th scope="col">Stints</th>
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
                <td className="num">{signedThousandths(team.vsField)} a lap</td>
                <td className="num">{team.stints}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollRegion>
    </>
  );
}
