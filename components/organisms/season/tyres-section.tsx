import type { SeasonData } from "@/lib/season/data";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { SeasonStrategyTable } from "./season-strategy-table";

/** Each race's tyre strategies. */
export function TyresSection({ data, year }: { data: SeasonData; year: number }) {
  return (
    <AnalysisSection
      id="tyres-title"
      title={<>Tyres</>}
      source={<>From every race of {year} so far</>}
      intro={
        <>
          How each race was run on tyres: the winner&apos;s strategy, the strategy most finishers used, and how many stops they typically made. Strategies are the
          compounds in order (S soft, M medium, H hard, I intermediate, W wet; a &quot;/&quot; marks tyres changed under a red flag, which isn&apos;t counted as a
          stop), the typical stint on each compound in laps, and how many stints started on a used set: tyres that had already done laps, mostly in qualifying. Open a race for every driver&apos;s stints, lap by
          lap.
        </>
      }
      limits={<>From OpenF1&apos;s stints; a race without them shows no strategy. Retirements are left out of the most common strategy and the stops. Sprints are left out.</>}
    >
      <SeasonStrategyTable strategy={data.strategy} year={year} />
    </AnalysisSection>
  );
}
