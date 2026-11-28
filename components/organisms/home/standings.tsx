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
              {standings.drivers.map((d) => (
                <tr key={d.driver}>
                  <td className="num left muted">{d.position}</td>
                  <th scope="row">
                    <span className={`drv ${styles.entry}`}>
                      <TeamBar colour={d.colour} />
                      <span className="code" style={{ fontSize: 17 }}>{d.fullName || d.name || d.code}</span>
                      <span className="name num">#{d.driver}</span>
                    </span>
                  </th>
                  <td className={`num ${styles.points}`}>{d.points}</td>
                  <td className="num muted">{d.position === 1 ? "—" : `−${leader - d.points}`}</td>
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
              {standings.teams.map((t) => (
                <tr key={t.team}>
                  <td className="num left muted">{t.position}</td>
                  <th scope="row">
                    <span className={`drv ${styles.entry}`}>
                      <TeamBar colour={t.colour} />
                      <span className={styles.points}>{t.team}</span>
                    </span>
                  </th>
                  <td className={`num ${styles.points}`}>{t.points}</td>
                  <td className="num muted">{t.position === 1 ? "—" : `−${teamLeader - t.points}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
