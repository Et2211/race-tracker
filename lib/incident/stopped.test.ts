import { describe, expect, it } from "vitest";
import type { Lap, LocationRow, PitRow } from "@/lib/openf1/types";
import { outlineFrom } from "@/lib/session/assemble";
import { fixture, telemetryFor } from "@/test/fixtures";
import { findStoppedCars } from "./stopped";

function setup(slug: string, outline: { file: string; driver: number; lap: number }, windows: { name: string; from: string; to: string }[]) {
  const lap = fixture<Lap[]>(slug, "laps").find((lap) => lap.driver_number === outline.driver && lap.lap_number === outline.lap)!;
  const lapOutline = outlineFrom(lap, fixture<LocationRow[]>(slug, `location.${outline.file}`))!;
  const telemetry = telemetryFor(slug, windows);
  return (flag: string, now: string, notBefore = 0, extraPits: PitRow[] = []) =>
    findStoppedCars({ flagAt: Date.parse(flag), now: Date.parse(now), notBefore, outline: lapOutline, cars: telemetry.cars, traces: telemetry.traces, pits: [...fixture<PitRow[]>(slug, "pit"), ...extraPits] });
}

describe("stopped-car inference on recorded incidents", () => {
  const madrid = setup("2026-madrid-race", { file: "outline-lap-63-49", driver: 63, lap: 49 }, [
    { name: "lap5-yellow-s23", from: "2026-09-13T13:12:05Z", to: "2026-09-13T13:13:05Z" },
    { name: "lap14-vsc-double-yellow-s5", from: "2026-09-13T13:26:30Z", to: "2026-09-13T13:29:40Z" },
  ]);
  const saoPaulo = setup("2026-sao-paulo-race", { file: "outline-lap-12-55", driver: 12, lap: 55 }, [
    { name: "lap17-double-yellow-s2", from: "2026-11-08T17:26:55Z", to: "2026-11-08T17:28:20Z" },
    { name: "lap61-double-yellow-s2", from: "2026-11-08T18:22:10Z", to: "2026-11-08T18:23:25Z" },
    { name: "lap63-double-yellow-s15", from: "2026-11-08T18:25:40Z", to: "2026-11-08T18:27:00Z" },
  ]);

  it("finds #44 at the lap-5 yellow (Madrid)", () => {
    const inference = madrid("2026-09-13T13:12:24Z", "2026-09-13T13:12:40Z");
    expect(inference.cars.map((car) => car.driver)).toEqual([44]);
    expect(inference.cars[0].arc / 10).toBeGreaterThan(4700);
    expect(inference.cars[0].arc / 10).toBeLessThan(4760);
  });

  it("still finds a car that stopped on track minutes after leaving the garage (a qualifying pit row's lane time is before it)", () => {
    // As at Abu Dhabi qualifying 2026: #5 left the garage at 14:27:49 after 531 s in the pits, and stopped on track at 14:30:49.
    const garage: PitRow = { date: "2026-09-13T13:10:00Z", driver_number: 44, lap_number: 4, lane_duration: 531 };
    expect(madrid("2026-09-13T13:12:24Z", "2026-09-13T13:12:40Z", 0, [garage]).cars.map((car) => car.driver)).toEqual([44]);
    // A stop inside the pit lane before the car came out is still left out.
    const stillIn: PitRow = { ...garage, date: "2026-09-13T13:12:40Z", lane_duration: 60 };
    expect(madrid("2026-09-13T13:12:24Z", "2026-09-13T13:12:40Z", 0, [stillIn]).cars).toEqual([]);
  });

  it("finds #18 before the lap-14 yellow (Madrid)", () => {
    const inference = madrid("2026-09-13T13:26:41Z", "2026-09-13T13:27:20Z");
    expect(inference.cars.map((car) => car.driver)).toContain(18);
    expect(inference.cars.find((car) => car.driver === 18)!.secondsBeforeFlag).toBeGreaterThan(0);
  });

  it("finds #51 at the lap-17 double yellow and #44 at lap 63 (São Paulo, wet)", () => {
    expect(saoPaulo("2026-11-08T17:28:00Z", "2026-11-08T17:28:15Z").cars.map((car) => car.driver)).toEqual([51]);
    expect(saoPaulo("2026-11-08T18:26:44Z", "2026-11-08T18:26:58Z").cars.map((car) => car.driver)).toEqual([44]);
  });

  it("finds nobody for the brief lap-61 double yellow", () => {
    const inference = saoPaulo("2026-11-08T18:23:14Z", "2026-11-08T18:23:20Z");
    expect(inference.cars).toEqual([]);
    expect(inference.confidence).toBe("none");
  });
});
