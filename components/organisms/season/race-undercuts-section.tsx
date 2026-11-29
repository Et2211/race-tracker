import Link from "next/link";
import type { RaceDetail } from "@/lib/season/race-detail";
import { CLOSE_GAP, MAX_RESPONSE } from "@/lib/season/undercut";
import { seasonHref } from "@/lib/season/views";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { BattleTable } from "./battle-table";
import { NotStoredNote } from "./not-stored-note";

/** The undercuts and overcuts of one race. */
export function RaceUndercutsSection({ detail }: { detail: RaceDetail }) {
  const { battles } = detail;
  return (
    <AnalysisSection
      id="race-undercuts-title"
      title={<>Undercuts and overcuts</>}
      source={<Link href={seasonHref(detail.year, "undercuts")} className="inline-link">Every race</Link>}
      intro={
        <>
          Cars within {CLOSE_GAP} s of each other that stopped a few laps apart. The car behind tried the undercut if it stopped first, the overcut if it stayed
          out; it worked if that car came out ahead. Gaps are the first car to stop against the other.
        </>
      }
      limits={<>Limits: the second stop within {MAX_RESPONSE} laps, no other stop in between, and no safety car, VSC or red flag in that time; stops under one aren&apos;t counted.</>}
    >
      {!battles ? <NotStoredNote what="Undercuts" /> : battles.length ? <BattleTable battles={battles} year={detail.year} /> : <p className="note">No close pairs stopped a few laps apart under green flags.</p>}
    </AnalysisSection>
  );
}
