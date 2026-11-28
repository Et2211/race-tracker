import type { StaticView } from "@/lib/dashboard/snapshot";
import type { Lap } from "@/lib/openf1/types";
import type { DriverSummary } from "@/lib/driver/summary";
import type { SessionKind } from "@/lib/session/types";
import { TabBody } from "./tab-body";
import { TabColumns } from "./tab-columns";
import { SummaryHeadlines } from "./summary-headlines";
import { PlacesCard } from "./places-card";
import { PitStopsCard } from "./pit-stops-card";
import { RaceControlCard } from "./race-control-card";

/** The driver's session at a glance: the numbers, places gained and lost, pit stops, and race control. */
export function SummaryTab({ summary, driver, view, laps, kind, live }: { summary: DriverSummary; driver: number; view: StaticView; laps: Lap[]; kind: SessionKind; live: boolean }) {
  const race = kind === "race";
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  return (
    <TabBody>
      <SummaryHeadlines summary={summary} race={race} />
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
