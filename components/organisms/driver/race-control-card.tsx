import { type DriverSummary } from "@/lib/driver/summary";
import { formatClock } from "@/lib/timing/format";
import { Chip, type ChipTone } from "@/components/atoms/chip";
import { EventList } from "@/components/molecules/event-list";
import { EventItem } from "@/components/molecules/event-item";
import { InsetCard } from "@/components/molecules/inset-card";

/** How a stewards' decision is marked. */
const STEWARD_TONE: Record<"penalty" | "investigation" | "no action" | "deleted", ChipTone> = { penalty: "penalty", investigation: "investigation", "no action": "noAction", deleted: "deleted" };

/** Race control's messages naming this driver, with the stewards' decisions marked. */
export function RaceControlCard({ summary: driverSummary }: { summary: DriverSummary }) {
  return (
    <InsetCard title="Race control about this driver">
      {driverSummary.messages.length === 0 ? (
        <p className="note" style={{ marginTop: 6 }}>No messages yet.</p>
      ) : (
        <EventList>
          {driverSummary.messages.map((message) => (
            <EventItem key={`${message.t}-${message.text}`} when={message.lap ? `L${message.lap}` : formatClock(message.t)}>
              {message.kind !== "other" && <Chip tone={STEWARD_TONE[message.kind]}>{message.kind.toUpperCase()}</Chip>} {message.text}
            </EventItem>
          ))}
        </EventList>
      )}
    </InsetCard>
  );
}
