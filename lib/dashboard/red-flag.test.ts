import { describe, expect, it } from "vitest";
import type { Driver, Lap, LocationRow, Meeting, PitRow, PositionRow, RaceControl, Session, SessionResult } from "@/lib/openf1/types";
import { assembleMeta, outlineFrom } from "@/lib/session/assemble";
import { fixture, telemetryFor } from "@/test/fixtures";
import { buildSnapshot, buildStatic } from "./snapshot";

// Madrid 2026, lap 5: #44 stopped at about 4730 m and "YELLOW IN TRACK SECTOR 23" went out at
// 13:12:24. The race went on under the yellow; here a red flag is added after it, as when a car
// stops, a yellow goes out, then the session is stopped (Abu Dhabi qualifying 2026, #5).
const slug = "2026-madrid-race";
const laps = fixture<Lap[]>(slug, "laps");
const outlineLap = laps.find((lap) => lap.driver_number === 63 && lap.lap_number === 49)!;
const outline = outlineFrom(outlineLap, fixture<LocationRow[]>(slug, "location.outline-lap-63-49"))!;
const telemetry = telemetryFor(slug, [{ name: "lap5-yellow-s23", from: "2026-09-13T13:12:05Z", to: "2026-09-13T13:13:05Z" }]);
const recorded = fixture<RaceControl[]>(slug, "race_control");

/** The recorded race with a red flag at `iso`; `yellowUntilRed` drops the yellow's all-clear, so it is still out when the red comes. */
function withRedFlagAt(iso: string, { yellowUntilRed = false } = {}) {
  const red = { ...recorded.find((row) => row.flag === "YELLOW")!, date: iso, category: "Flag", flag: "RED", scope: "Track", sector: null, message: "RED FLAG" } as RaceControl;
  const kept = recorded.filter((row) => !(yellowUntilRed && row.flag === "CLEAR" && row.date.startsWith("2026-09-13T13:12")));
  const raceControl = [...kept.filter((row) => row.date < iso), red, ...kept.filter((row) => row.date >= iso)];
  const meta = assembleMeta({
    session: fixture<Session>(slug, "session"),
    meeting: fixture<Meeting>(slug, "meeting"),
    drivers: fixture<Driver[]>(slug, "drivers"),
    laps,
    raceControl,
    positions: fixture<PositionRow[]>(slug, "position"),
    intervals: [],
    pits: fixture<PitRow[]>(slug, "pit"),
    results: fixture<SessionResult[]>(slug, "session_result"),
    outline,
    outlineNote: "",
    multiviewer: null,
    learned: null,
    qualifying: null,
    source: "fixtures",
  });
  return (at: string) => buildSnapshot(meta, buildStatic(meta), telemetry, Date.parse(at));
}

describe("a red flag's cause", () => {
  it("is the car that stopped just before it, circled on the map, while the yellow it replaced is gone", () => {
    const snapshot = withRedFlagAt("2026-09-13T13:12:30Z")("2026-09-13T13:12:50Z");
    expect(snapshot.red).toBe(true);
    expect(snapshot.flags).toEqual([]);
    expect(snapshot.redFlag).toMatchObject({ raisedAt: "13:12:30", inferred: true, confidence: "medium" });
    const first = snapshot.redFlag!.stopped[0];
    expect(first).toMatchObject({ driver: 44, role: "first" });
    expect(first.x).not.toBeNull();
  });

  it("is still found when the red flag comes well after the yellow, looking back to the yellow", () => {
    // 31 s after the yellow, which is still out: further back than the usual 30 s look-back from the flag.
    const snapshot = withRedFlagAt("2026-09-13T13:12:55Z", { yellowUntilRed: true })("2026-09-13T13:13:00Z");
    expect(snapshot.redFlag!.stopped.map((car) => car.driver)).toContain(44);
    // Without the yellow before it, a stop that long before the red flag is not counted.
    expect(withRedFlagAt("2026-09-13T13:12:55Z")("2026-09-13T13:13:00Z").redFlag!.stopped).toEqual([]);
  });

  it("is not there before the red flag", () => {
    expect(withRedFlagAt("2026-09-13T13:12:30Z")("2026-09-13T13:12:20Z").redFlag).toBeNull();
  });
});
