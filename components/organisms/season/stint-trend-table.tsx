import { compoundName } from "@/lib/driver/tyres";
import type { StintTrend } from "@/lib/season/tyre-wear";
import { measuredText, wearRange } from "@/lib/season/tyre-wear-words";
import { DriverCodeLink } from "@/components/molecules/driver-code-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";

/** Every stint's lap time trend in one race, least wear first. */
export function StintTrendTable({ trends, year }: { trends: StintTrend[]; year: number }) {
  const sorted = [...trends].sort((first, second) => first.slope - second.slope);
  return (
    <ScrollRegion label="Every stint's trend">
      <table className="timing">
        <caption className="sr-only">Every stint&apos;s lap time trend, least wear first: driver, compound, laps, wear a lap and the timed trend</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Driver</th>
            <th scope="col" className="left">Compound</th>
            <th scope="col">Laps</th>
            <th scope="col">Wear a lap</th>
            <th scope="col">Timed</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((trend) => (
            <tr key={`${trend.number}-${trend.from}`}>
              <th scope="row" className="left"><DriverCodeLink year={year} number={trend.number} code={trend.code} colour={trend.colour} /></th>
              <td className="left">{compoundName(trend.compound)}</td>
              <td className="num" title={`${trend.laps} clean laps`}>{trend.from}–{trend.to}</td>
              <td className="num strong">{wearRange(trend.slope)}</td>
              <td className="num muted">{measuredText(trend.slope)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
