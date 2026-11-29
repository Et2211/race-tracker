import type { RaceDigest } from "@/lib/season/race-digest";
import { DriverCodeLink } from "@/components/molecules/driver-code-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";

type RaceDriver = RaceDigest["drivers"][number];

const place = (value: number | null) => (value === null ? "–" : `P${value}`);
const finishText = (driver: RaceDriver) => (driver.position !== null ? `P${driver.position}` : driver.status === "did not start" ? "DNS" : driver.status === "disqualified" ? "DSQ" : "DNF");
const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0");

/** Every driver's race: grid, after lap 1, finish, and places made and lost on track and around stops. */
export function RacePlacesTable({ drivers, year }: { drivers: RaceDriver[]; year: number }) {
  const sorted = [...drivers].sort((first, second) => (first.position ?? 99) - (second.position ?? 99) || (second.laps ?? 0) - (first.laps ?? 0));
  return (
    <ScrollRegion label="Every driver's race">
      <table className="timing">
        <caption className="sr-only">Every driver&apos;s race: grid, place after lap 1, finish, and places made and lost on track and around pit stops</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Driver</th>
            <th scope="col">Grid</th>
            <th scope="col">Lap 1</th>
            <th scope="col">Finish</th>
            <th scope="col" title="Passes made / lost on track">On track</th>
            <th scope="col" title="Places made / lost around pit stops (either car's)">Around stops</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((driver) => (
            <tr key={driver.number}>
              <th scope="row" className="left"><DriverCodeLink year={year} number={driver.number} code={driver.code} colour={driver.colour} /></th>
              <td className="num">{place(driver.grid)}</td>
              <td className="num" title={driver.grid !== null && driver.lapOne !== null ? `${signed(driver.grid - driver.lapOne)} on lap 1` : undefined}>{place(driver.lapOne)}</td>
              <td className="num strong">{finishText(driver)}</td>
              <td className="num">{driver.passes.made.track} / {driver.passes.lost.track}</td>
              <td className="num">{driver.passes.made.pit} / {driver.passes.lost.pit}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
