import type { RaceDetail } from "@/lib/season/race-detail";
import { FUEL_EFFECT, MIN_STINT_LAPS, MIN_STINTS } from "@/lib/season/tyre-wear";
import { seasonHref } from "@/lib/season/views";
import Link from "next/link";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { InsetCard } from "@/components/molecules/inset-card";
import { NotStoredNote } from "./not-stored-note";
import { RaceWearTable } from "./race-wear-table";
import { StintTrendTable } from "./stint-trend-table";

/** How fast lap times rose through the stints of one race. */
export function RaceWearSection({ detail }: { detail: RaceDetail }) {
  const { wear } = detail;
  return (
    <AnalysisSection
      id="race-wear-title"
      title={<>Tyre wear</>}
      source={<Link href={seasonHref(detail.year, "wear")} className="inline-link">Every race</Link>}
      intro={
        <>
          How much time the tyres lost each lap as they aged: the trend of each stint&apos;s clean lap times, then the typical stint on each compound. Each figure is a
          range, the timed trend plus {FUEL_EFFECT.low.toFixed(2)}–{FUEL_EFFECT.high.toFixed(2)} s a lap, as cars also get quicker as fuel burns off.
        </>
      }
      limits={
        <>
          Limits: clean laps from the second lap on the tyres, in stints of at least {MIN_STINT_LAPS} such laps; a compound needs {MIN_STINTS} stints. The track
          getting quicker, managing tyres, or easing off all look like less wear. Intermediates and wets are left out.
        </>
      }
    >
      {!wear ? (
        <NotStoredNote what="Tyre wear" />
      ) : wear.trends.length ? (
        <>
          {Object.keys(wear.compounds).length ? <RaceWearTable compounds={wear.compounds} /> : <p className="note">No compound had {MIN_STINTS} stints long enough to measure.</p>}
          <InsetCard title="Every stint">
            <StintTrendTable trends={wear.trends} year={detail.year} />
          </InsetCard>
        </>
      ) : (
        <p className="note">No stint had {MIN_STINT_LAPS} clean laps on slicks to measure.</p>
      )}
    </AnalysisSection>
  );
}
