import type { DriverStewards } from "@/lib/season/stewards";
import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import { driverHref } from "@/lib/season/links";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./stewards-driver-table.module.css";

/** Every driver's dealings with the stewards, most penalties first. */
export function StewardsDriverTable({ drivers, year }: { drivers: DriverStewards[]; year: number }) {
  return (
    <ScrollRegion label="Stewards' record by driver">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Stewards&apos; record by driver, {year}: incidents investigated and their outcome, penalties, warnings and deleted laps</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Driver</th>
            <th scope="col" title="Incidents the stewards noted or investigated">Incidents</th>
            <th scope="col" title="Of those, reviewed with no further action">Cleared</th>
            <th scope="col" title="Of those, ending in a penalty">Penalised</th>
            <th scope="col" title="Penalty decisions, including reprimands">Penalties</th>
            <th scope="col" title="Black and white flags">Warnings</th>
            <th scope="col" title="Laps deleted in qualifying">Deleted Q</th>
            <th scope="col" title="Laps deleted in the race">Deleted R</th>
          </tr>
        </thead>
        <tbody>
          {drivers.map((driver) => (
            <tr key={driver.number}>
              <th scope="row" className="left">
                <span className={styles.driver}>
                  <TeamBar colour={driver.colour} height={14} />
                  <PlainLink href={driverHref(year, driver.number)} className="code" title={`${driver.team}: their season`}>{driver.code}</PlainLink>
                </span>
              </th>
              <td className="num">{driver.incidents}</td>
              <td className="num muted">{driver.cleared}</td>
              <td className="num muted">{driver.penalised}</td>
              <td className="num strong">{driver.penalties}</td>
              <td className="num">{driver.warnings}</td>
              <td className="num">{driver.deletedLaps.qualifying}</td>
              <td className="num">{driver.deletedLaps.race}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
