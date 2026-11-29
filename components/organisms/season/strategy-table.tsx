import type { StrategyDigest } from "@/lib/season/strategy";
import { compoundName } from "@/lib/driver/tyres";
import { ChartTable } from "@/components/molecules/chart/chart-table";

/** Every driver's stints in a race, as a table. */
export function StrategyTable({ strategy, resultHeading = "Result" }: { strategy: StrategyDigest; /** "Now" for a race still running. */ resultHeading?: string }) {
  return (
    <ChartTable summary="Every stint as a table" label="Every stint">
      <table className="timing">
        <thead>
          <tr>
            <th scope="col" className="left">Driver</th>
            <th scope="col">{resultHeading}</th>
            <th scope="col" className="left">Stints</th>
          </tr>
        </thead>
        <tbody>
          {strategy.drivers.map((driver) => (
            <tr key={driver.number}>
              <th scope="row" className="left">{driver.code}</th>
              <td className="num">{driver.finish !== null ? `P${driver.finish}` : driver.status}</td>
              <td className="left">
                {driver.stints.length
                  ? driver.stints.map((stint) => `${stint.compound ? compoundName(stint.compound) : "?"} ${stint.from}–${stint.to}${stint.ageAtStart ? ` (used, ${stint.ageAtStart} laps)` : ""}${stint.redFlag ? " (fitted under the red flag)" : ""}`).join(" · ")
                  : "–"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartTable>
  );
}
