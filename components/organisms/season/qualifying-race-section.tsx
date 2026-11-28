import type { SeasonData } from "@/lib/season/data";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { QualifyingRaceTable } from "./qualifying-race-table";

/** Each driver's typical qualifying, grid and finishing place. */
export function QualifyingRaceSection({ data, year }: { data: SeasonData; year: number }) {
  return (
    <AnalysisSection
      id="quali-race-title"
      title={<>Qualifying against the race</>}
      source={<>From every qualifying and race of {year} so far</>}
      intro={
        <>
          Where each driver typically qualified, started and finished, and how many places they typically made up from the grid to the flag. Saturday specialists sit
          higher in qualifying than at the finish; strong racers the other way round.
        </>
      }
      limits={
        <>
          Limits: the grid is the order at lights out, so grid penalties and pit lane starts are in it. A race not finished counts as a retirement, not in the average
          finish, so a breakdown doesn&apos;t drag it down; a driver with few finishes has an average from few races (hover a figure for how many). Sprints are left out.
        </>
      }
    >
      <QualifyingRaceTable data={data.qualifyingRace} year={year} />
    </AnalysisSection>
  );
}
