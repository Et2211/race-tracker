import { type DriverSummary } from "@/lib/driver/summary";
import { compoundName as compound } from "@/lib/driver/tyres";
import { InsetCard } from "@/components/molecules/inset-card";
import { MiniTable } from "@/components/molecules/mini-table";

/** Each stop: lap, tyres, time in the pit lane and stationary. */
export function PitStopsCard({ summary: driverSummary, live }: { summary: DriverSummary; live: boolean }) {
  return (
    <InsetCard title="Pit stops">
      {driverSummary.pitStops.length === 0 ? (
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
            {driverSummary.pitStops.map((stop) => (
              <tr key={stop.t}>
                <td className="num left">{stop.lap}</td>
                <td className="left">{compound(stop.from)} → {stop.to ? compound(stop.to) : "?"}</td>
                <td className="num">{stop.lane !== null ? `${stop.lane.toFixed(1)} s` : "–"}</td>
                <td className="num">{stop.stationary !== null ? `${stop.stationary.toFixed(1)} s` : live ? "not published yet" : "not recorded"}</td>
              </tr>
            ))}
          </tbody>
        </MiniTable>
      )}
    </InsetCard>
  );
}
