import type { SeasonData } from "@/lib/season/data";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { driverOrder } from "@/lib/season/pace-series";
import { DriverMeasureCompare } from "./driver-measure-compare";
import { RacecraftTable } from "./racecraft-table";

/** Each driver's opening laps and passes. */
export function RacecraftSection({ data, year }: { data: SeasonData; year: number }) {
  return (
    <AnalysisSection
      id="racecraft-title"
      title={<>Racecraft</>}
      source={<>From every race of {year} so far</>}
      intro={
        <>
          Places gained on lap 1 (from the grid to the end of the opening lap), then every change of place through the races, split by why: passes on track, places
          changed around pit stops (strategy rather than racing), and places gained from cars retiring. Net is passes on track made minus lost.
        </>
      }
      limits={
        <>
          Limits: passes come from the position feed (a change of order between two cars), which matches OpenF1&apos;s own overtakes list closely but can split or merge
          a few in the lap 1 scramble. A pass within a minute of either car&apos;s pit stop counts as the stop. A car counts as retiring from the start of its final lap, so
          a genuine pass on a car that then broke down that lap counts as a retirement. Races a driver didn&apos;t start aren&apos;t counted. Sprints are left out.
        </>
      }
    >
      <DriverMeasureCompare key="passes" drivers={data.drivers} rounds={data.pace.rounds} measures={["passes"]} {...driverOrder(data.driverPace.drivers)} label="Net passes through the season" note={<>Passes on track made minus lost, added up race by race: the table&apos;s Net. A running total starts at a driver&apos;s first race and stops at their last, flat through any round they missed; it breaks at a round with nothing stored.</>} />
      <RacecraftTable racecraft={data.racecraft} year={year} />
    </AnalysisSection>
  );
}
