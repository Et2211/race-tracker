import type { StewardsPenalty } from "@/lib/season/stewards";
import { decisionText } from "@/lib/season/stewards-words";
import { EventItem } from "@/components/molecules/event-item";
import { EventList } from "@/components/molecules/event-list";

/** Every penalty decision of the season, by round. */
export function PenaltyList({ penalties }: { penalties: StewardsPenalty[] }) {
  if (!penalties.length) return <p className="note">No penalties so far.</p>;
  return (
    <EventList>
      {penalties.map((penalty, index) => (
        <EventItem key={`${penalty.round}-${penalty.kind}-${penalty.code}-${index}`} when={<>R{penalty.round}</>}>
          <strong>{penalty.code}</strong> {decisionText(penalty.decision)} <span className="muted">· {penalty.label} {penalty.kind}</span>
        </EventItem>
      ))}
    </EventList>
  );
}
