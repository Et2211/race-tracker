import type { SeasonData } from "@/lib/season/data";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { PitCrewsTable } from "./pit-crews-table";

/** Each team's pit stops: how quick its crew is, and its time in the pit lane. */
export function PitStopsSection({ data, year }: { data: SeasonData; year: number }) {
  return (
    <AnalysisSection
      id="pits-title"
      title={<>Pit stops</>}
      source={<>From every race of {year} so far</>}
      intro={
        <>
          Each team&apos;s pit stops: the stationary time (the crew&apos;s part, from the car stopping to it leaving), and the time in the pit lane against the rest of
          the field at the same race (raw pit lane times mostly measure the circuit). Typical figures are medians; hover a best time for who and where.
        </>
      }
      limits={
        <>
          Limits: stationary times are as OpenF1 records them, to a tenth of a second, and not for every stop (the Timed column says how many). A stop with a
          penalty served, a repair or a problem is longer; medians keep a few of those from moving the typical time, but a team with few stops can still be
          dominated by them. A stop served with a penalty or a drive-through makes a slow pit lane time too. Sprints are left out.
        </>
      }
    >
      <PitCrewsTable pitCrews={data.pitCrews} year={year} />
    </AnalysisSection>
  );
}
