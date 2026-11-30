import { describe, expect, it } from "vitest";
import type { Driver, Lap, Meeting, PitRow, PositionRow, RaceControl, Session, SessionResult } from "@/lib/openf1/types";
import { assembleMeta, outlineFrom } from "@/lib/session/assemble";
import { fixture } from "@/test/fixtures";
import { circuitShape, circuitShapeFromMultiViewer, summarize } from "./summary";
import type { LocationRow } from "@/lib/openf1/types";
import { placeOf } from "@/lib/openf1/place";

function metaFor(slug: string, outline?: { file: string; driver: number; lap: number }) {
  const laps = fixture<Lap[]>(slug, "laps");
  const lap = outline ? laps.find((lap) => lap.driver_number === outline.driver && lap.lap_number === outline.lap)! : null;
  return assembleMeta({
    session: fixture<Session>(slug, "session"),
    meeting: fixture<Meeting>(slug, "meeting"),
    drivers: fixture<Driver[]>(slug, "drivers"),
    laps,
    raceControl: fixture<RaceControl[]>(slug, "race_control"),
    positions: fixture<PositionRow[]>(slug, "position"),
    intervals: [],
    pits: fixture<PitRow[]>(slug, "pit"),
    results: fixture<SessionResult[]>(slug, "session_result"),
    outline: lap && outline ? outlineFrom(lap, fixture<LocationRow[]>(slug, `location.${outline.file}`)) : null,
    outlineNote: "",
    multiviewer: null,
    learned: null,
    qualifying: null,
    source: "fixtures",
  });
}

describe("session summary", () => {
  const race = summarize(metaFor("2026-madrid-race"));

  it("lists the official classification in order, with the winner first and no gap", () => {
    const official = fixture<SessionResult[]>("2026-madrid-race", "session_result").filter((sessionResult) => placeOf(sessionResult.position)).sort((first, second) => placeOf(first.position)! - placeOf(second.position)!);
    expect(race.classification.slice(0, 3).map((result) => result.driver)).toEqual(official.slice(0, 3).map((sessionResult) => sessionResult.driver_number));
    expect(race.classification[0].gap).toBeNull();
    expect(race.classification[1].gap).toMatch(/^\+\d+\.\d{3}$/);
  });

  it("counts the lap-14 VSC and the race's laps", () => {
    expect(race.incidents.vsc).toBe(1);
    expect(race.incidents.safetyCar).toBe(0);
    expect(race.laps).toBe(57);
  });

  it("finds the fastest lap of the race", () => {
    expect(race.fastestLap).toEqual({ driver: 63, lap: 49, seconds: 95.587 });
  });

  it("uses the deciding phase's gap in qualifying", () => {
    const summary = summarize(metaFor("2026-sao-paulo-qualifying"));
    expect(summary.kind).toBe("qualifying");
    expect(summary.classification[0].gap).toBeNull();
    expect(summary.fastestLap).toBeNull();
  });

  it("draws the circuit as a closed path", () => {
    const shape = circuitShape(metaFor("2026-madrid-race", { file: "outline-lap-63-49", driver: 63, lap: 49 }))!;
    expect(shape.path.startsWith("M")).toBe(true);
    expect(shape.path.endsWith("Z")).toBe(true);
    expect(shape.circuitKey).toBe(153);
  });
});

describe("circuitShapeFromMultiViewer", () => {
  // A 40-point ring, as MultiViewer lists a track: x and y in separate arrays.
  const ring = Array.from({ length: 40 }, (_, index) => (index / 40) * 2 * Math.PI);
  const file = { x: ring.map((angle) => Math.round(Math.cos(angle) * 5000)), y: ring.map((angle) => Math.round(Math.sin(angle) * 3000)), rotation: 0 };

  it("draws the track line in the map box, starting at its first point", () => {
    const shape = circuitShapeFromMultiViewer({ circuitKey: 147, name: "Algarve International Circuit", year: 2027 }, file)!;
    expect(shape).toMatchObject({ circuitKey: 147, name: "Algarve International Circuit", year: 2027 });
    expect(shape.path.startsWith(`M${shape.startX} ${shape.startY}`)).toBe(true);
    expect(shape.path.endsWith(" Z")).toBe(true);
    const numbers = shape.path.match(/-?[\d.]+/g)!.map(Number);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numbers)).toBeLessThanOrEqual(600);
  });

  it("draws nothing without a track line", () => {
    expect(circuitShapeFromMultiViewer({ circuitKey: 1, name: "None", year: 2027 }, null)).toBeNull();
    expect(circuitShapeFromMultiViewer({ circuitKey: 1, name: "None", year: 2027 }, { x: [1, 2], y: [1] })).toBeNull();
  });
});
