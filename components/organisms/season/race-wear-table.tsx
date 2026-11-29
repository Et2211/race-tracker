import { compoundName } from "@/lib/driver/tyres";
import { WEAR_COMPOUNDS, type RaceWear } from "@/lib/season/tyre-wear";
import { measuredText, wearRange } from "@/lib/season/tyre-wear-words";
import { ScrollRegion } from "@/components/molecules/scroll-region";

/** Tyre wear a lap in one race, compound by compound. */
export function RaceWearTable({ compounds }: { compounds: RaceWear["compounds"] }) {
  const used = WEAR_COMPOUNDS.filter((compound) => compounds[compound]);
  return (
    <ScrollRegion label="Tyre wear by compound">
      <table className="timing">
        <caption className="sr-only">Tyre wear a lap by compound: a range allowing for the fuel effect, the timed trend, and the stints it is from</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Compound</th>
            <th scope="col">Wear a lap</th>
            <th scope="col">Timed</th>
            <th scope="col">Stints</th>
          </tr>
        </thead>
        <tbody>
          {used.map((compound) => (
            <tr key={compound}>
              <th scope="row" className="left">{compoundName(compound)}</th>
              <td className="num strong">{wearRange(compounds[compound]!.slope)}</td>
              <td className="num muted">{measuredText(compounds[compound]!.slope)}</td>
              <td className="num">{compounds[compound]!.stints}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
