import type { SeasonData } from "@/lib/season/data";
import { CLOSE_GAP, MAX_RESPONSE } from "@/lib/season/undercut";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { InsetCard } from "@/components/molecules/inset-card";
import { UndercutRaceTable } from "./undercut-race-table";
import { UndercutTeamTable } from "./undercut-team-table";

/** Undercuts and overcuts: when close cars stopped a few laps apart, who came out ahead. */
export function UndercutsSection({ data, year }: { data: SeasonData; year: number }) {
  const { undercuts } = data;
  return (
    <AnalysisSection
      id="undercuts-title"
      title={<>Undercuts and overcuts</>}
      source={<>From every race of {year} so far</>}
      intro={
        <>
          Two cars within {CLOSE_GAP} s of each other; one stops, the other a few laps later. If the car behind stopped first, it tried the undercut: new tyres
          sooner. If the car behind stayed out, it tried the overcut: a clear track on old tyres. Either worked if that car came out ahead. &quot;Stopping
          first&quot; is the time the first car to stop typically gained on the other. Open a race for each battle.
        </>
      }
      limits={
        <>
          Limits: gaps are where the cars crossed the line, at the end of the lap before the first stop and at the end of the second car&apos;s out-lap; the second
          stop must come within {MAX_RESPONSE} laps, with no other stop in between and no safety car, VSC or red flag in that time. A slow stop, a passing move
          on the out-lap, or a team stopping for another reason all count the same. Sprints are left out.
        </>
      }
    >
      {undercuts.races.length ? (
        <>
          <UndercutRaceTable undercuts={undercuts} year={year} />
          {undercuts.teams.length ? (
            <InsetCard title="By team, credited to the car behind">
              <UndercutTeamTable teams={undercuts.teams} year={year} />
            </InsetCard>
          ) : null}
        </>
      ) : (
        <p className="note">Undercuts start once a race of {year} is stored.</p>
      )}
    </AnalysisSection>
  );
}
