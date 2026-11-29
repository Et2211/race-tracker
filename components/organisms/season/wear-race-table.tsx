import { compoundName } from "@/lib/driver/tyres";
import { raceHref } from "@/lib/season/links";
import { WEAR_COMPOUNDS, type TyreWear, type WearCompound } from "@/lib/season/tyre-wear";
import { measuredText, wearRange } from "@/lib/season/tyre-wear-words";
import { PlainLink } from "@/components/atoms/plain-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./wear-race-table.module.css";

const cell = (trend: { slope: number; stints: number } | undefined, what: string) =>
  trend ? <span title={`Timed: ${measuredText(trend.slope)}, the typical of ${trend.stints} ${what}`}>{wearRange(trend.slope)}</span> : "–";

/** Tyre wear a lap by compound: the season's typical race, then each race; a race opens its strategy page. */
export function WearRaceTable({ wear, year }: { wear: TyreWear; year: number }) {
  const used = WEAR_COMPOUNDS.filter((compound: WearCompound) => wear.season[compound]);
  return (
    <ScrollRegion label="Tyre wear by race">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Tyre wear a lap by compound, {year}: the season, then each race. A range, allowing for the fuel effect.</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Race</th>
            {used.map((compound) => <th key={compound} scope="col">{compoundName(compound)}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className="left">Season, typically</th>
            {used.map((compound) => <td key={compound} className="num">{cell(wear.season[compound] && { slope: wear.season[compound].slope, stints: wear.season[compound].races }, "races")}</td>)}
          </tr>
          {wear.races.map((race) => (
            <tr key={race.round}>
              <th scope="row" className="left"><PlainLink href={raceHref(year, race.round)}>R{race.round} {race.label}</PlainLink></th>
              {used.map((compound) => <td key={compound} className="num">{cell(race.compounds[compound], "stints")}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
