import Link from "next/link";
import type { RaceDetail } from "@/lib/season/race-detail";
import { seasonHref } from "@/lib/season/views";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { NotStoredNote } from "./not-stored-note";
import { RaceStewardsTable } from "./race-stewards-table";

/** What race control said about each driver in one race. */
export function RaceStewardsSection({ detail }: { detail: RaceDetail }) {
  const { stewards } = detail;
  return (
    <AnalysisSection
      id="race-stewards-title"
      title={<>Stewards</>}
      source={<Link href={seasonHref(detail.year, "stewards")} className="inline-link">Every race</Link>}
      intro={<>Every driver race control named: incidents noted or investigated, penalty decisions, black and white flags, and laps deleted, each counted once.</>}
      limits={<>Limits: decisions published after the race (or after it was stored) aren&apos;t in race control, so an incident can show no decision.</>}
    >
      {!stewards ? <NotStoredNote what="Race control" /> : stewards.length ? <RaceStewardsTable entries={stewards} year={detail.year} /> : <p className="note">Race control named no driver.</p>}
    </AnalysisSection>
  );
}
