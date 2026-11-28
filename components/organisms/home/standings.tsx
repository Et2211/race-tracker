import type { HomeData } from "@/lib/home/data";
import { ledeClass, panelClass } from "@/components/atoms/panel";
import { TeamBar } from "@/components/atoms/team-bar";
import styles from "./standings.module.css";

/** Both championship tables after the latest scoring session, with each entry's gap to the leader. */
export function Standings({ standings }: { standings: NonNullable<HomeData["standings"]> }) {
  const leader = standings.drivers[0]?.points ?? 0;
  const teamLeader = standings.teams[0]?.points ?? 0;
  return (
    <section className={panelClass()} aria-labelledby="standings-title">
      <div>
        <h2 id="standings-title">Championship</h2>
        <p className={ledeClass}>After the {standings.after}.</p>
      </div>
      <div className={styles.tables}>
        <div className="scroll" tabIndex={0} role="region" aria-label="Drivers' championship">
          <table className="timing">
            <caption className="sr-only">Drivers&apos; championship</caption>
            <thead>
              <tr><th scope="col" className="left">P</th><th scope="col" className="left">Driver</th><th scope="col">Points</th><th scope="col">Gap</th></tr>
            </thead>
            <tbody>
              {standings.drivers.map((driver) => (
                <tr key={driver.driver}>
                  <td className="num left muted">{driver.position}</td>
                  <th scope="row">
                    <span className={styles.entry}>
                      <TeamBar colour={driver.colour} />
                      <span className="code" style={{ fontSize: 17 }}>{driver.fullName || driver.name || driver.code}</span>
                      <span className="name num">#{driver.driver}</span>
                    </span>
                  </th>
                  <td className={`num ${styles.points}`}>{driver.points}</td>
                  <td className="num muted">{driver.position === 1 ? "—" : `−${leader - driver.points}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="scroll" tabIndex={0} role="region" aria-label="Constructors' championship">
          <table className="timing">
            <caption className="sr-only">Constructors&apos; championship</caption>
            <thead>
              <tr><th scope="col" className="left">P</th><th scope="col" className="left">Team</th><th scope="col">Points</th><th scope="col">Gap</th></tr>
            </thead>
            <tbody>
              {standings.teams.map((team) => (
                <tr key={team.team}>
                  <td className="num left muted">{team.position}</td>
                  <th scope="row">
                    <span className={styles.entry}>
                      <TeamBar colour={team.colour} />
                      <span className={styles.points}>{team.team}</span>
                    </span>
                  </th>
                  <td className={`num ${styles.points}`}>{team.points}</td>
                  <td className="num muted">{team.position === 1 ? "—" : `−${teamLeader - team.points}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
