import { signedTenths, tenths } from "@/lib/season/pit-crews-words";
import type { RaceStop } from "@/lib/season/race-detail";
import { DriverCodeLink } from "@/components/molecules/driver-code-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";

/** Every pit stop in one race, in lap order. */
export function RaceStopsTable({ stops, year }: { stops: RaceStop[]; year: number }) {
  const quickest = Math.min(...stops.flatMap((stop) => (stop.stationary !== null ? [stop.stationary] : [])));
  return (
    <ScrollRegion label="Every pit stop">
      <table className="timing">
        <caption className="sr-only">Every pit stop in lap order: driver, team, time stationary, and time in the pit lane against the race&apos;s median stop</caption>
        <thead>
          <tr>
            <th scope="col">Lap</th>
            <th scope="col" className="left">Driver</th>
            <th scope="col" className="left">Team</th>
            <th scope="col">Stationary</th>
            <th scope="col" title="Time in the pit lane against the race's median stop; negative: quicker">Pit lane vs field</th>
          </tr>
        </thead>
        <tbody>
          {stops.map((stop) => (
            <tr key={`${stop.driver}-${stop.lap}`}>
              <td className="num">{stop.lap}</td>
              <th scope="row" className="left"><DriverCodeLink year={year} number={stop.driver} code={stop.code} colour={stop.colour} /></th>
              <td className="left">{stop.team}</td>
              <td className={stop.stationary === quickest ? "num strong" : "num"}>{tenths(stop.stationary)}</td>
              <td className="num">{signedTenths(stop.laneVsField)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
