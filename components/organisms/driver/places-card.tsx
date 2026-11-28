import type { Lap } from "@/lib/openf1/types";
import type { Pass } from "@/lib/driver/passes";
import { lapAt, type DriverSummary } from "@/lib/driver/summary";
import { EventList } from "@/components/molecules/event-list";
import { EventItem } from "@/components/molecules/event-item";
import { InsetCard } from "@/components/molecules/inset-card";
import { MiniTable } from "@/components/molecules/mini-table";

function placesBy(made: Pass[], lost: Pass[], kind: Pass["kind"]): { gained: number; lost: number } {
  return { gained: made.filter((pass) => pass.kind === kind).length, lost: lost.filter((pass) => pass.kind === kind).length };
}

/** Places gained and lost, by cause, and the latest passes. */
export function PlacesCard({ summary: driverSummary, driver, laps, code }: { summary: DriverSummary; driver: number; laps: Lap[]; code: (n: number) => string }) {
  const rows: [string, Pass["kind"]][] = [["Passes on track", "track"], ["Around pit stops", "pit"], ["Cars retiring", "retirement"]];
  const recent = [...driverSummary.passes.made.map((pass) => ({ pass, gained: true })), ...driverSummary.passes.lost.map((pass) => ({ pass, gained: false }))].sort((first, second) => second.pass.t - first.pass.t).slice(0, 8);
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
            const count = placesBy(driverSummary.passes.made, driverSummary.passes.lost, kind);
            return <tr key={kind}><th scope="row" className="left">{label}</th><td className="num">{count.gained}</td><td className="num">{count.lost}</td></tr>;
          })}
        </tbody>
      </MiniTable>
      {recent.length > 0 && (
        <EventList>
          {recent.map(({ pass, gained }) => (
            <EventItem key={`${pass.t}-${pass.by}-${pass.of}`} when={<>L{lapAt(laps, driver, pass.t) ?? "?"}</>}>
              {gained ? `Passed ${code(pass.of)}` : `Passed by ${code(pass.by)}`}
              {pass.kind === "pit" ? " around a pit stop" : pass.kind === "retirement" ? " (retiring)" : ""}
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
