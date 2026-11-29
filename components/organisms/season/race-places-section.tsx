import Link from "next/link";
import type { RaceDetail } from "@/lib/season/race-detail";
import { seasonHref } from "@/lib/season/views";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { NotStoredNote } from "./not-stored-note";
import { RacePlacesTable } from "./race-places-table";

/** Where each driver started and finished, and the places they made and lost. */
export function RacePlacesSection({ detail }: { detail: RaceDetail }) {
  return (
    <AnalysisSection
      id="race-places-title"
      title={<>Places</>}
      source={<Link href={seasonHref(detail.year, "racecraft")} className="inline-link">Every race</Link>}
      intro={<>Each driver&apos;s grid slot, place after lap 1 and finish, with the places made and lost: passes on track, and places that changed around pit stops.</>}
      limits={<>Limits: from the position feed; a place lost to a car that retired counts neither way. Grid slots are where the cars lined up, after any penalties.</>}
    >
      {detail.drivers ? <RacePlacesTable drivers={detail.drivers} year={detail.year} /> : <NotStoredNote what="Places" />}
    </AnalysisSection>
  );
}
