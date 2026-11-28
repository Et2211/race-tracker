import type { StaticView } from "@/lib/dashboard/snapshot";
import type { Lap } from "@/lib/openf1/types";
import type { Pass } from "@/lib/driver/passes";
import { lapAt, type DriverSummary } from "@/lib/driver/summary";
import type { SessionKind } from "@/lib/session/types";
import { formatClock, formatLapTime } from "@/lib/timing/format";
import { compoundName as compound } from "@/lib/driver/tyres";
import { ordinal, plural } from "@/lib/driver/words";
import { Chip, type ChipTone } from "@/components/atoms/chip";
import { EventItem, EventList } from "@/components/molecules/event-list";
import { InsetCard } from "@/components/molecules/inset-card";
import { MiniTable } from "@/components/molecules/mini-table";
import { StatTile, StatTiles } from "@/components/molecules/stat-tile";
import { TabBody, TabColumns } from "./tab-layout";

/** How a stewards' decision is marked. */
const STEWARD_TONE: Record<"penalty" | "investigation" | "no action" | "deleted", ChipTone> = { penalty: "penalty", investigation: "investigation", "no action": "noAction", deleted: "deleted" };

/** The driver's session at a glance: the numbers, places gained and lost, pit stops, and race control. */
export function SummaryTab({ summary, driver, view, laps, kind, live }: { summary: DriverSummary; driver: number; view: StaticView; laps: Lap[]; kind: SessionKind; live: boolean }) {
  const race = kind === "race";
  const code = (n: number) => view.drivers[n]?.code ?? `#${n}`;
  return (
    <TabBody>
      <Headlines summary={summary} race={race} />
      {race && (
        <TabColumns>
          <PlacesCard summary={summary} driver={driver} laps={laps} code={code} />
          <PitStopsCard summary={summary} live={live} />
        </TabColumns>
      )}
      <RaceControlCard summary={summary} />
    </TabBody>
  );
}

/** Position, laps, best lap, speed trap and tyres. */
function Headlines({ summary: s, race }: { summary: DriverSummary; race: boolean }) {
  const change = s.grid !== null && s.position !== null ? s.grid - s.position : null;
  return (
    <StatTiles>
      {s.position !== null && (
        <StatTile
          label="Position"
          value={`P${s.position}`}
          sub={race && s.grid !== null ? (change === 0 ? `Started P${s.grid}` : `Started P${s.grid}, ${change! > 0 ? `${change} up` : `${-change!} down`}`) : undefined}
        />
      )}
      <StatTile label="Laps" value={String(s.lapsDone)} sub={s.deletedLaps ? `${plural(s.deletedLaps, "lap time")} deleted` : undefined} />
      <StatTile label="Best lap" value={s.bestLap ? formatLapTime(s.bestLap.time) : "–"} sub={s.bestLap ? `Lap ${s.bestLap.lap}` : "No timed lap yet"} />
      <StatTile label="Speed trap" value={s.trap ? `${s.trap.speed} km/h` : "–"} sub={s.trap ? `Lap ${s.trap.lap} · ${s.trap.rank === 1 ? "fastest" : `${ordinal(s.trap.rank)} fastest`} of ${s.trap.of}` : "No reading yet"} />
      {s.tyre && <StatTile label="Tyres" value={compound(s.tyre.compound)} sub={`${s.tyre.age === null ? "Age not known" : `${plural(s.tyre.age, "lap")} old`} · ${plural(s.tyre.stops, "stop")}`} />}
    </StatTiles>
  );
}

function placesBy(made: Pass[], lost: Pass[], kind: Pass["kind"]): { gained: number; lost: number } {
  return { gained: made.filter((p) => p.kind === kind).length, lost: lost.filter((p) => p.kind === kind).length };
}

/** Places gained and lost, by cause, and the latest passes. */
function PlacesCard({ summary: s, driver, laps, code }: { summary: DriverSummary; driver: number; laps: Lap[]; code: (n: number) => string }) {
  const rows: [string, Pass["kind"]][] = [["Passes on track", "track"], ["Around pit stops", "pit"], ["Cars retiring", "retirement"]];
  const recent = [...s.passes.made.map((p) => ({ p, gained: true })), ...s.passes.lost.map((p) => ({ p, gained: false }))].sort((a, b) => b.p.t - a.p.t).slice(0, 8);
  return (
    <InsetCard title="Places gained and lost">
      <MiniTable caption="Places gained and lost by cause">
        <thead>
          <tr>
            <th scope="col" className="left">How</th>
            <th scope="col">Gained</th>
            <th scope="col">Lost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, kind]) => {
            const n = placesBy(s.passes.made, s.passes.lost, kind);
            return <tr key={kind}><th scope="row" className="left">{label}</th><td className="num">{n.gained}</td><td className="num">{n.lost}</td></tr>;
          })}
        </tbody>
      </MiniTable>
      {recent.length > 0 && (
        <EventList>
          {recent.map(({ p, gained }) => (
            <EventItem key={`${p.t}-${p.by}-${p.of}`} when={<>L{lapAt(laps, driver, p.t) ?? "?"}</>}>
              {gained ? `Passed ${code(p.of)}` : `Passed by ${code(p.by)}`}
              {p.kind === "pit" ? " around a pit stop" : p.kind === "retirement" ? " (retiring)" : ""}
            </EventItem>
          ))}
        </EventList>
      )}
      <p className="note" style={{ marginTop: 8 }}>
        From the position feed: a pass is a change of order between two cars. Within a minute of either car&apos;s pit stop it counts as the stop.
      </p>
    </InsetCard>
  );
}

/** Each stop: lap, tyres, time in the pit lane and stationary. */
function PitStopsCard({ summary: s, live }: { summary: DriverSummary; live: boolean }) {
  return (
    <InsetCard title="Pit stops">
      {s.pitStops.length === 0 ? (
        <p className="note" style={{ marginTop: 6 }}>No stops yet.</p>
      ) : (
        <MiniTable caption="Pit stops">
          <thead>
            <tr>
              <th scope="col" className="left">Lap</th>
              <th scope="col" className="left">Tyres</th>
              <th scope="col">Pit lane</th>
              <th scope="col">Stationary</th>
            </tr>
          </thead>
          <tbody>
            {s.pitStops.map((p) => (
              <tr key={p.t}>
                <td className="num left">{p.lap}</td>
                <td className="left">{compound(p.from)} → {p.to ? compound(p.to) : "?"}</td>
                <td className="num">{p.lane !== null ? `${p.lane.toFixed(1)} s` : "–"}</td>
                <td className="num">{p.stationary !== null ? `${p.stationary.toFixed(1)} s` : live ? "not published yet" : "not recorded"}</td>
              </tr>
            ))}
          </tbody>
        </MiniTable>
      )}
    </InsetCard>
  );
}

/** Race control's messages naming this driver, with the stewards' decisions marked. */
function RaceControlCard({ summary: s }: { summary: DriverSummary }) {
  return (
    <InsetCard title="Race control about this driver">
      {s.messages.length === 0 ? (
        <p className="note" style={{ marginTop: 6 }}>No messages yet.</p>
      ) : (
        <EventList>
          {s.messages.map((m) => (
            <EventItem key={`${m.t}-${m.text}`} when={m.lap ? `L${m.lap}` : formatClock(m.t)}>
              {m.kind !== "other" && <Chip tone={STEWARD_TONE[m.kind]}>{m.kind.toUpperCase()}</Chip>} {m.text}
            </EventItem>
          ))}
        </EventList>
      )}
    </InsetCard>
  );
}
