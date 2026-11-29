import type { StewardsPenalty } from "@/lib/season/stewards";
import { decisionText } from "@/lib/season/stewards-words";
import { EventItem } from "@/components/molecules/event-item";
import { EventList } from "@/components/molecules/event-list";
import Link from "next/link";
import { raceViewHref } from "@/lib/season/race-views";

/** Every penalty decision of the season, by round; a race's opens the race's stewards. */
export function PenaltyList({ penalties, year }: { penalties: StewardsPenalty[]; year: number }) {
  if (!penalties.length) return <p className="note">No penalties so far.</p>;
  return (
    <EventList>
      {penalties.map((penalty, index) => (
        <EventItem key={`${penalty.round}-${penalty.kind}-${penalty.code}-${index}`} when={<>R{penalty.round}</>}>
          <strong>{penalty.code}</strong> {decisionText(penalty.decision)} <span className="muted">· {penalty.kind === "race" ? <Link href={raceViewHref(year, penalty.round, "stewards")} className="inline-link">{penalty.label} race</Link> : <>{penalty.label} {penalty.kind}</>}</span>
        </EventItem>
      ))}
    </EventList>
  );
}
