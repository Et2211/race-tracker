import { type DriverSummary } from "@/lib/driver/summary";
import { formatLapTime } from "@/lib/timing/format";
import { compoundName as compound } from "@/lib/driver/tyres";
import { ordinal, plural } from "@/lib/driver/words";
import { StatTile } from "@/components/molecules/stat-tile";
import { StatTiles } from "@/components/molecules/stat-tiles";

/** Position, laps, best lap, speed trap and tyres. */
export function Headlines({ summary: s, race }: { summary: DriverSummary; race: boolean }) {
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
