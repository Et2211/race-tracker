import type { SeasonData } from "@/lib/season/data";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { CarPace } from "./car-pace";

/** Car pace: each team's qualifying gap to the fastest car, round by round. */
export function CarPaceSection({ data, year }: { data: SeasonData; year: number }) {
  return (
    <AnalysisSection
      id="pace-title"
      title={<>Car pace</>}
      source={<>From every qualifying of {year} so far</>}
      intro={
        <>
          How far each team&apos;s fastest car was behind the fastest car in qualifying, round by round. Zero is the fastest car; lower down is slower. Times are the official
          classification&apos;s best of Q1, Q2 and Q3.
        </>
      }
      limits={
        <>
          Limits: a team knocked out in Q1 or Q2 set its time on a slower track than the Q3 runners, and rain or a red flag can leave some teams several percent back (those
          rounds are marked ▼ where they leave the scale). The typical gap is the median, so one such round doesn&apos;t move it. A car disqualified or left out of the
          classification counts as no time. Sprint qualifying is left out.
        </>
      }
    >
      <CarPace pace={data.pace} year={year} />
    </AnalysisSection>
  );
}
