import { netTrack, type Racecraft } from "@/lib/season/racecraft";
import { signedAverage, signedCount } from "@/lib/season/racecraft-words";
import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import { driverHref } from "@/lib/season/links";
import { DivergingBar } from "@/components/molecules/diverging-bar";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./racecraft-table.module.css";

/** Every driver's season of racecraft, most net places on track first. */
export function RacecraftTable({ racecraft, year }: { racecraft: Racecraft; year: number }) {
  if (!racecraft.drivers.length) return <p className="note">Racecraft starts once a race of {year} is stored.</p>;
  const widest = Math.max(1, ...racecraft.drivers.map((driver) => Math.abs(netTrack(driver))));
  return (
    <ScrollRegion label="Racecraft by driver">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Racecraft by driver, {year}: places gained on lap 1, and passes made and lost on track, around pit stops and from retirements</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Driver</th>
            <th scope="col">Races</th>
            <th scope="col" title="Places gained on lap 1: total, and per race">Lap 1</th>
            <th scope="col" title="Passes on track made and lost">On track</th>
            <th scope="col">Net</th>
            <th scope="col" title="Places made and lost around pit stops, net">Pit stops</th>
            <th scope="col" title="Places gained from cars retiring">Retirements</th>
          </tr>
        </thead>
        <tbody>
          {racecraft.drivers.map((driver) => (
            <tr key={driver.number}>
              <th scope="row" className="left">
                <span className={styles.driver}>
                  <TeamBar colour={driver.colour} height={14} />
                  <PlainLink href={driverHref(year, driver.number)} className="code" title={`${driver.team}: their season`}>{driver.code}</PlainLink>
                </span>
              </th>
              <td className="num">{driver.races}</td>
              <td className="num" title={`${driver.lapOne.races} races with a grid slot and a lap 1 place`}>
                {signedCount(driver.lapOne.gained)} <span className="muted">({signedAverage(driver.lapOne.gained, driver.lapOne.races)})</span>
              </td>
              <td className="num">{driver.made.track} / {driver.lost.track}</td>
              <td className="num">
                <span className={styles.netCell}>
                  <DivergingBar value={netTrack(driver)} max={widest} colour={driver.colour} />
                  <span className={styles.net}>{signedCount(netTrack(driver))}</span>
                </span>
              </td>
              <td className="num">{signedCount(driver.made.pit - driver.lost.pit)}</td>
              <td className="num">{driver.made.retirement}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
