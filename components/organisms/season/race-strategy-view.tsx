import Link from "next/link";
import type { RaceStrategy } from "@/lib/season/strategy";
import { compoundName } from "@/lib/driver/tyres";
import { seasonHref } from "@/lib/season/views";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { CompoundLegend } from "@/components/molecules/compound-legend";
import { StrategyChart } from "./strategy-chart";
import { StrategyTable } from "./strategy-table";

/** One race's tyre strategies: every driver's stints, lap by lap. */
export function RaceStrategyView({ race, year }: { race: RaceStrategy; year: number }) {
  const compounds = race.strategy.drivers.flatMap((driver) => driver.stints.map((stint) => stint.compound));
  const redFlag = race.strategy.drivers.some((driver) => driver.stints.some((stint) => stint.redFlag));
  return (
    <AnalysisSection
      id="race-strategy-title"
      title={<>Tyre strategy</>}
      source={<Link href={seasonHref(year, "tyres")} className="inline-link">Every race</Link>}
      intro={
        <>
          {race.winner ? <>The winner, {race.winner.code}, ran {race.winner.strategy}. </> : null}
          {race.common ? <>The most common strategy was {race.common.strategy} ({race.common.count} of {race.common.of} finishers). </> : null}
          {race.longest ? <>The longest stint was {race.longest.code}&apos;s, {race.longest.laps} laps{race.longest.compound ? ` on ${compoundName(race.longest.compound).toLowerCase()}` : ""}. </> : null}
          Finishing order from the top{redFlag ? <>; a red line marks tyres fitted under the red flag, which isn&apos;t counted as a stop</> : null}; hatching marks a set that had already done laps (often in qualifying); point at a stint for its laps and the tyre&apos;s age.
        </>
      }
      limits={<>From OpenF1&apos;s stints. A tyre&apos;s age at the start counts laps it had already done (in qualifying or earlier), so &quot;used&quot; can mean scrubbed.</>}
    >
      <CompoundLegend compounds={compounds} usedSets={race.strategy.drivers.some((driver) => driver.stints.some((stint) => stint.ageAtStart))} />
      <StrategyChart strategy={race.strategy} label={race.label} />
      <StrategyTable strategy={race.strategy} />
    </AnalysisSection>
  );
}
