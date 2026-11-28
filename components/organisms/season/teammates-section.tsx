import type { SeasonData } from "@/lib/season/data";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { TeammateHeadToHead } from "./teammate-head-to-head";

/** Teammates against each other in qualifying and the race. */
export function TeammatesSection({ data, year }: { data: SeasonData; year: number }) {
  return (
    <AnalysisSection
      id="teammates-title"
      title={<>Teammate head-to-head</>}
      source={<>From every qualifying and race of {year} so far</>}
      intro={
        <>
          Teammates have the same car, so beating each other is the fairest comparison there is. Qualifying: who was classified ahead, and the gap in the last phase both
          set a time in. Race: who finished ahead (the only one to finish, if the other didn&apos;t), and the pace gap on laps both ran clean on the same tyres.
        </>
      }
      limits={
        <>
          Limits: clean laps leave out lap 1, pit laps, safety car, VSC and red flag laps, laps over 7% off a driver&apos;s best and deleted laps; a race needs five such laps
          shared on the same compound for a pace gap, and the same compound can still be a different age. A retirement counts as finishing behind, whatever caused it. The
          typical gaps are medians over the rounds with a gap. Sprints are left out.
        </>
      }
    >
      <TeammateHeadToHead headToHead={data.headToHead} year={year} />
    </AnalysisSection>
  );
}
