import type { StewardsEntry } from "@/lib/season/stewards";
import { DriverCodeLink } from "@/components/molecules/driver-code-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";

/** What race control said about each driver in one race. */
export function RaceStewardsTable({ entries, year }: { entries: StewardsEntry[]; year: number }) {
  return (
    <ScrollRegion label="Stewards by driver">
      <table className="timing">
        <caption className="sr-only">What race control said about each driver: incidents and how they ended, penalties, black and white flags, and laps deleted</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Driver</th>
            <th scope="col" title="Investigated or noted; cleared; penalised">Incidents</th>
            <th scope="col" className="left">Penalties</th>
            <th scope="col" title="Black and white flags">Warnings</th>
            <th scope="col">Laps deleted</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.number}>
              <th scope="row" className="left"><DriverCodeLink year={year} number={entry.number} code={entry.code} colour={entry.colour} /></th>
              <td className="num" title={`${entry.cleared} cleared, ${entry.penalised} penalised`}>{entry.incidents}</td>
              <td className="left">{entry.penalties.length ? entry.penalties.join(" · ") : "–"}</td>
              <td className="num">{entry.warnings || "–"}</td>
              <td className="num">{entry.deletedLaps || "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
