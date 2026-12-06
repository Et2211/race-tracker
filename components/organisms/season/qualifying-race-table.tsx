import type { QualifyingRace } from "@/lib/season/qualifying-race";
import { averageChange, averagePlace } from "@/lib/season/qualifying-race-words";
import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import { driverHref } from "@/lib/season/links";
import { DivergingBar } from "@/components/molecules/diverging-bar";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./qualifying-race-table.module.css";

/** Every driver's typical finishing, grid and qualifying place, and the places they make up on Sundays; best average finish first. */
export function QualifyingRaceTable({ data, year }: { data: QualifyingRace; year: number }) {
  if (!data.drivers.length) return <p className="note">This starts once a qualifying or race of {year} is stored.</p>;
  const widest = Math.max(1, ...data.drivers.map((driver) => Math.abs(driver.gained.average ?? 0)));
  return (
    <ScrollRegion label="Qualifying against the race by driver">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Qualifying against the race by driver, {year}: average finishing, grid and qualifying place, places gained, and retirements</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Driver</th>
            <th scope="col" title="Average finishing position, races finished only">Finish</th>
            <th scope="col" title="Average grid slot, grid penalties included">Grid</th>
            <th scope="col" title="Average classified qualifying position">Qualifying</th>
            <th scope="col" title="Average places made up from the grid to the flag">Gained</th>
            <th scope="col">Retired</th>
          </tr>
        </thead>
        <tbody>
          {data.drivers.map((driver) => (
            <tr key={driver.number}>
              <th scope="row" className="left">
                <span className={styles.driver}>
                  <TeamBar colour={driver.colour} height={14} />
                  <PlainLink href={driverHref(year, driver.number)} className="code" title={`${driver.team}: their season`}>{driver.code}</PlainLink>
                </span>
              </th>
              <td className="num strong" title={`${driver.finish.count} races finished`}>{averagePlace(driver.finish.average)}</td>
              <td className="num" title={`${driver.grid.count} races`}>{averagePlace(driver.grid.average)}</td>
              <td className="num" title={`${driver.qualifying.count} qualifying sessions`}>{averagePlace(driver.qualifying.average)}</td>
              <td className="num" title={`${driver.gained.count} races with a grid slot and a finish`}>
                <span className={styles.gainedCell}>
                  <DivergingBar value={driver.gained.average ?? 0} max={widest} colour={driver.colour} />
                  <span className={styles.gained}>{averageChange(driver.gained.average)}</span>
                </span>
              </td>
              <td className="num">{driver.retirements}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
