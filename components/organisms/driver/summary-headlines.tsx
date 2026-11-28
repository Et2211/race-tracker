import { type DriverSummary } from "@/lib/driver/summary";
import { formatLapTime } from "@/lib/timing/format";
import { compoundName as compound } from "@/lib/driver/tyres";
import { ordinal, plural } from "@/lib/driver/words";
import { StatTile } from "@/components/molecules/stat-tile";
import { StatTiles } from "@/components/molecules/stat-tiles";

/** Position, laps, best lap, speed trap and tyres. */
export function SummaryHeadlines({ summary: driverSummary, race }: { summary: DriverSummary; race: boolean }) {
  const change = driverSummary.grid !== null && driverSummary.position !== null ? driverSummary.grid - driverSummary.position : null;
  return (
    <StatTiles>
      {driverSummary.position !== null && (
        <StatTile
          label="Position"
          value={`P${driverSummary.position}`}
          sub={race && driverSummary.grid !== null ? (change === 0 ? `Started P${driverSummary.grid}` : `Started P${driverSummary.grid}, ${change! > 0 ? `${change} up` : `${-change!} down`}`) : undefined}
        />
      )}
      <StatTile label="Laps" value={String(driverSummary.lapsDone)} sub={driverSummary.deletedLaps ? `${plural(driverSummary.deletedLaps, "lap time")} deleted` : undefined} />
      <StatTile label="Best lap" value={driverSummary.bestLap ? formatLapTime(driverSummary.bestLap.time) : "–"} sub={driverSummary.bestLap ? `Lap ${driverSummary.bestLap.lap}` : "No timed lap yet"} />
      <StatTile label="Speed trap" value={driverSummary.trap ? `${driverSummary.trap.speed} km/h` : "–"} sub={driverSummary.trap ? `Lap ${driverSummary.trap.lap} · ${driverSummary.trap.rank === 1 ? "fastest" : `${ordinal(driverSummary.trap.rank)} fastest`} of ${driverSummary.trap.of}` : "No reading yet"} />
      {driverSummary.tyre && <StatTile label="Tyres" value={compound(driverSummary.tyre.compound)} sub={`${driverSummary.tyre.age === null ? "Age not known" : `${plural(driverSummary.tyre.age, "lap")} old`} · ${plural(driverSummary.tyre.stops, "stop")}`} />}
    </StatTiles>
  );
}
