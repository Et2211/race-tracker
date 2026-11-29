import Link from "next/link";
import type { RaceDetail } from "@/lib/season/race-detail";
import { tenths } from "@/lib/season/pit-crews-words";
import { seasonHref } from "@/lib/season/views";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { NotStoredNote } from "./not-stored-note";
import { RaceStopsTable } from "./race-stops-table";

/** Every pit stop in one race. */
export function RacePitsSection({ detail }: { detail: RaceDetail }) {
  const { stops } = detail;
  const timed = (stops ?? []).filter((stop) => stop.stationary !== null).sort((first, second) => first.stationary! - second.stationary!);
  const best = timed[0];
  return (
    <AnalysisSection
      id="race-pits-title"
      title={<>Pit stops</>}
      source={<Link href={seasonHref(detail.year, "pits")} className="inline-link">Every race</Link>}
      intro={
        <>
          Every stop, in lap order{best ? <>; the quickest stationary was {best.code}&apos;s, {tenths(best.stationary)} on lap {best.lap}</> : null}. Pit lane times
          are against the race&apos;s median stop, as the lane&apos;s length differs from circuit to circuit.
        </>
      }
      limits={<>Limits: stationary times come from OpenF1 to a tenth, and not for every stop; a stop under a safety car or red flag counts the same as any other.</>}
    >
      {!stops ? <NotStoredNote what="Pit stops" /> : stops.length ? <RaceStopsTable stops={stops} year={detail.year} /> : <p className="note">No pit stops.</p>}
    </AnalysisSection>
  );
}
