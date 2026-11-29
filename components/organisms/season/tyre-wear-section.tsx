import type { SeasonData } from "@/lib/season/data";
import { FUEL_EFFECT, MIN_STINT_LAPS, MIN_STINTS } from "@/lib/season/tyre-wear";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { InsetCard } from "@/components/molecules/inset-card";
import { WearRaceTable } from "./wear-race-table";
import { WearTeamTable } from "./wear-team-table";

/** How fast lap times rose as tyres aged: by compound and race, and each team against the field. */
export function TyreWearSection({ data, year }: { data: SeasonData; year: number }) {
  const { wear } = data;
  return (
    <AnalysisSection
      id="wear-title"
      title={<>Tyre wear</>}
      source={<>From clean laps in every race of {year} so far</>}
      intro={
        <>
          How much time tyres lose each lap as they age. In every stint, the trend of the lap times; then the typical stint on each compound, race by race. Cars
          also get quicker as fuel burns off, which hides some of the wear, so each figure is a range: the timed trend plus {FUEL_EFFECT.low.toFixed(2)}–
          {FUEL_EFFECT.high.toFixed(2)} s a lap for the fuel. Point at a figure for the timed trend. The team table needs no such allowance: it compares stints on
          the same compound in the same race, where the fuel effect is the same for everyone.
        </>
      }
      limits={
        <>
          Limits: clean laps only (no lap 1, pit laps, safety car, VSC or red flag laps, laps over 7% off the driver&apos;s best, or deleted laps), from the second
          lap on the tyres, in stints of at least {MIN_STINT_LAPS} such laps; a race needs {MIN_STINTS} stints on a compound. The fuel effect is an estimate, and the
          track getting quicker, drivers managing their tyres, or easing off with a lead all look like less wear. Intermediates and wets, and sprints, are left out.
        </>
      }
    >
      {wear.races.length ? (
        <>
          <WearRaceTable wear={wear} year={year} />
          <InsetCard title="By team, against the field">
            <WearTeamTable teams={wear.teams} year={year} />
          </InsetCard>
        </>
      ) : (
        <p className="note">Tyre wear starts once a race of {year} is stored.</p>
      )}
    </AnalysisSection>
  );
}
