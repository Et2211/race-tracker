import { describe, expect, it } from "vitest";
import type { Lap, PitRow, PositionRow, SessionResult, Stint } from "@/lib/openf1/types";
import { fixture, raceControl, telemetryFor } from "@/test/fixtures";
import { isRetiredAt, retirements } from "@/lib/incident/retired";
import { floorIndex } from "@/lib/session/telemetry";

import { labelRetirements, passes } from "./passes";
import { carsNamed, driverSummary, type SummaryInput } from "./summary";

// 2026 Spanish GP race: full position, pit, stint and result feeds.
const slug = "2026-madrid-race";
const rc = raceControl(slug);
const positions = fixture<PositionRow[]>(slug, "position").sort((first, second) => Date.parse(first.date) - Date.parse(second.date));
const laps = fixture<Lap[]>(slug, "laps");
const pits = fixture<PitRow[]>(slug, "pit");
const results = fixture<SessionResult[]>(slug, "session_result");
const stints = fixture<Stint[]>(slug, "stints");
const start = Date.parse(rc.find((message) => message.message === "SESSION STARTED")!.date);
const all = passes(positions, pits, start);
const input: SummaryInput = { kind: "race", laps, raceControl: rc, positions, pits, stints, passes: all, start, live: false };
const at = (hms: string) => Date.parse(`2026-09-13T${hms}Z`);

describe("passes", () => {
  it("matches OpenF1's own overtakes list", () => {
    const official = fixture<{ date: string; overtaking_driver_number: number; overtaken_driver_number: number }[]>(slug, "overtakes");
    const found = official.filter((overtake) => all.some((pass) => pass.by === overtake.overtaking_driver_number && pass.of === overtake.overtaken_driver_number && Math.abs(pass.t - Date.parse(overtake.date)) <= 3000));
    // 120 of 123; the other three are in the lap-1 scramble, where rows for one change arrive split.
    expect(found.length).toBeGreaterThanOrEqual(120);
    expect(all.length).toBeLessThanOrEqual(official.length);
  });

  it("labels places lost by pitting as pit stops, not passes on track", () => {
    for (const pass of all.filter((pass) => pass.kind === "pit")) {
      const stop = pits.find((pit) => (pit.driver_number === pass.by || pit.driver_number === pass.of) && Math.abs(pass.t - Date.parse(pit.date)) <= 100_000);
      expect(stop, `${pass.by} passing ${pass.of}`).toBeDefined();
    }
  });

  it("labels passing a retiring car only once it has visibly stopped", () => {
    // #18 broke down on its final lap: #77 went by at 13:26:40 with #18 at 8 km/h, and #18 sat
    // still from about 13:27:00.
    const telemetry = telemetryFor(slug, [{ name: "lap14-vsc-double-yellow-s5", from: "2026-09-13T13:26:30Z", to: "2026-09-13T13:29:40Z" }]);
    const finalLaps = retirements(results, laps);
    const label = (time: number) =>
      labelRetirements(all, time, {
        finalLapStart: (driver) => finalLaps.get(driver),
        stoppedBy: (driver, at) => !!telemetry.traces.get(driver) && isRetiredAt(telemetry.traces.get(driver)!, finalLaps.get(driver)!, at),
        speedAt: (driver, at) => {
          const car = telemetry.cars.get(driver);
          const index = car ? floorIndex(car.t, at) : -1;
          return car && index >= 0 && at - car.t[index] < 2000 ? car.speed[index] : null;
        },
      }).find((pass) => pass.by === 77 && pass.of === 18)!.kind;
    expect(label(at("13:26:45"))).toBe("track");
    expect(label(at("13:27:30"))).toBe("retirement");
    // Before any results (live) or without car data, it stays a pass on track.
    expect(all.find((pass) => pass.by === 77 && pass.of === 18)!.kind).toBe("track");
  });
});

describe("driver summary", () => {
  it("has the grid at lights out and the order at the end", () => {
    const grid = fixture<{ driver_number: number; position: number }[]>("2026-madrid-qualifying", "starting_grid");
    for (const gridSlot of grid) expect(driverSummary(input, gridSlot.driver_number, start + 1000).grid, `#${gridSlot.driver_number}`).toBe(gridSlot.position);
    for (const sessionResult of results.filter((result) => result.position !== null)) expect(driverSummary(input, sessionResult.driver_number, at("15:00:00")).position, `#${sessionResult.driver_number}`).toBe(sessionResult.position);
  });

  it("uses nothing from after the replay time", () => {
    const time = at("13:45:00");
    for (const driver of [1, 12, 44, 63]) {
      const summary = driverSummary(input, driver, time);
      expect(summary.pitStops.every((pitStop) => pitStop.t <= time)).toBe(true);
      expect(summary.messages.every((message) => message.t <= time)).toBe(true);
      expect([...summary.passes.made, ...summary.passes.lost].every((pass) => pass.t <= time)).toBe(true);
      if (summary.bestLap) {
        const lap = laps.find((lap) => lap.driver_number === driver && lap.lap_number === summary.bestLap!.lap)!;
        expect(Date.parse(lap.date_start!) + lap.lap_duration! * 1000).toBeLessThanOrEqual(time);
      }
    }
  });

  it("leaves deleted laps out of the best lap and keeps the stop details", () => {
    // #12 on lap 25: one stop on lap 14 (medium to hard, 3.0 s stationary), two laps deleted for track limits.
    const summary = driverSummary(input, 12, at("13:45:00"));
    expect(summary.pitStops).toMatchObject([{ lap: 14, stationary: 3, from: "MEDIUM", to: "HARD" }]);
    expect(summary.deletedLaps).toBe(2);
    expect(summary.tyre).toMatchObject({ compound: "HARD", stops: 1 });
    expect(summary.messages.map((message) => message.kind)).toEqual(["deleted", "deleted"]);
  });
});

describe("cars named in race control", () => {
  const row = (message: string, driver_number: number | null = null, flag: string | null = null) => ({ date: "", category: "Other", flag, scope: null, sector: null, driver_number, lap_number: null, qualifying_phase: null, message });
  it("reads every car a message names, but not blue flags", () => {
    expect(carsNamed(row("FIA STEWARDS: TURN 4 INCIDENT INVOLVING CARS 55 (SAI) AND 14 (ALO) NOTED"))).toEqual([55, 14]);
    expect(carsNamed(row("CAR 12 (ANT) TIME 1:39.145 DELETED - TRACK LIMITS AT TURN 6 LAP 23 15:41:55"))).toEqual([12]);
    expect(carsNamed(row("WAVED BLUE FLAG FOR CAR 30 (LAW) TIMED AT 13:40:01", 30, "BLUE"))).toEqual([]);
  });
});
