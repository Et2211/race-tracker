import { describe, expect, it } from "vitest";
import type { LocationRow } from "@/lib/openf1/types";
import { fixture, telemetryFor } from "@/test/fixtures";
import { traceAt } from "./telemetry";

const WINDOWS = [{ name: "lap5-yellow-s23", from: "2026-09-13T13:12:05Z", to: "2026-09-13T13:13:05Z" }];

describe("telemetry encoding", () => {
  it("round-trips every location sample exactly", () => {
    const rows = fixture<LocationRow[]>("2026-madrid-race", "location.lap5-yellow-s23").filter((locationRow) => !(locationRow.x === 0 && locationRow.y === 0));
    const index = telemetryFor("2026-madrid-race", WINDOWS);
    for (const locationRow of rows.slice(0, 2000)) {
      const point = traceAt(index.traces.get(locationRow.driver_number)!, Date.parse(locationRow.date));
      expect(point).not.toBeNull();
      expect(point!.x).toBeCloseTo(locationRow.x, 6);
      expect(point!.y).toBeCloseTo(locationRow.y, 6);
    }
  });

  it("reports which times are covered", () => {
    const index = telemetryFor("2026-madrid-race", WINDOWS);
    expect(index.covers(Date.parse("2026-09-13T13:12:30Z"))).toBe(true);
    expect(index.covers(Date.parse("2026-09-13T13:20:00Z"))).toBe(false);
  });
});
