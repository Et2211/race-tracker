import { readFileSync } from "node:fs";
import path from "node:path";
import type { CarDataRow, LocationRow, RaceControl } from "@/lib/openf1/types";
import { encodeChunk, TelemetryIndex } from "@/lib/session/telemetry";

/** Read a recorded OpenF1 response from fixtures/openf1/<slug>/<name>.json. */
export const fixture = <T,>(slug: string, name: string): T =>
  JSON.parse(readFileSync(path.join(process.cwd(), "fixtures", "openf1", slug, `${name}.json`), "utf8")) as T;

export const raceControl = (slug: string) => fixture<RaceControl[]>(slug, "race_control").sort((first, second) => Date.parse(first.date) - Date.parse(second.date));

/** Telemetry index built the same way the browser builds it, through the compact encoding. */
export function telemetryFor(slug: string, windows: { name: string; from: string; to: string }[]): TelemetryIndex {
  const index = new TelemetryIndex();
  windows.forEach((chunkWindow, position) => {
    const chunk = encodeChunk(position, Date.parse(chunkWindow.from), Date.parse(chunkWindow.to), fixture<LocationRow[]>(slug, `location.${chunkWindow.name}`), fixture<CarDataRow[]>(slug, `car_data.${chunkWindow.name}`));
    index.add(JSON.parse(JSON.stringify(chunk)));
  });
  return index;
}
