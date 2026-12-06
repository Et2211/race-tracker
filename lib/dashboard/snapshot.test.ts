import { describe, expect, it } from "vitest";
import type { Driver, Lap, Meeting, PitRow, PositionRow, RaceControl, Session, SessionResult } from "@/lib/openf1/types";
import { assembleMeta } from "@/lib/session/assemble";
import { TelemetryIndex } from "@/lib/session/telemetry";
import { fixture } from "@/test/fixtures";
import { buildSnapshot, buildStatic } from "./snapshot";

const slug = "2026-madrid-race";
const meta = assembleMeta({
  session: fixture<Session>(slug, "session"),
  meeting: fixture<Meeting>(slug, "meeting"),
  drivers: fixture<Driver[]>(slug, "drivers"),
  laps: fixture<Lap[]>(slug, "laps"),
  raceControl: fixture<RaceControl[]>(slug, "race_control"),
  positions: fixture<PositionRow[]>(slug, "position"),
  intervals: [],
  pits: fixture<PitRow[]>(slug, "pit"),
  results: fixture<SessionResult[]>(slug, "session_result"),
  outline: null,
  outlineNote: "",
  multiviewer: null,
  learned: null,
  qualifying: null,
  source: "fixtures",
});
const view = buildStatic(meta);
const at = (iso: string) => buildSnapshot(meta, view, new TelemetryIndex(), Date.parse(iso));

describe("the race's total laps", () => {
  it("is the last lap of a stored race", () => expect(view.totalLaps).toBe(Math.max(...meta.laps.map((lap) => lap.lap_number))));
  it("is the planned distance for a live race, which has no laps counted yet", () => {
    expect(buildStatic({ ...meta, laps: [], plannedLaps: 57 }).totalLaps).toBe(57);
    expect(buildStatic({ ...meta, laps: [] }).totalLaps).toBeNull();
    // Once laps exist they win: the planned distance is only for want of them.
    expect(buildStatic({ ...meta, plannedLaps: 99 }).totalLaps).toBe(view.totalLaps);
  });
});

describe("before lights out", () => {
  it("counts down to the formation lap at the scheduled time (13:00), then shows it until lights out", () => {
    expect(at("2026-09-13T12:59:30Z").start).toEqual({ kind: "countdown", to: "formation", at: Date.parse("2026-09-13T13:00:00Z"), extra: 0 });
    expect(at("2026-09-13T13:02:00Z").start).toMatchObject({ kind: "formation", extra: 0 });
    expect(at("2026-09-13T13:05:00Z").start).toBeNull();
  });

  it("live, waits for race control (or lap 1) before calling the race started", () => {
    const sessionStart = Date.parse("2026-09-13T13:00:00Z");
    const live = { ...meta, source: "live" as const, laps: [], raceControl: meta.raceControl.filter((message) => Date.parse(message.date) < sessionStart) };
    // 13:02: past the span's guessed start (5 minutes before lights out), with no lights out in the feed yet.
    const snapshot = buildSnapshot(live, buildStatic(live), new TelemetryIndex(), Date.parse("2026-09-13T13:02:00Z"));
    expect(snapshot.beforeStart).toBe(true);
    expect(snapshot.start).toMatchObject({ kind: "formation", extra: 0 });
  });

  // Lights out ("SESSION STARTED", and every car's lap 1) was at 13:04:04.248.
  it("is not part of lap 1, and pre-race messages are not labelled lap 1", () => {
    const snapshot = at("2026-09-13T13:02:00Z");
    expect(snapshot.beforeStart).toBe(true);
    expect(snapshot.lap).toBe(0);
    expect(snapshot.log.length).toBeGreaterThan(0);
    for (const entry of snapshot.log) {
      expect(entry.pre).toBe(true);
      expect(entry.lap).toBeNull();
    }
  });

  it("ends at lights out", () => {
    const snapshot = at("2026-09-13T13:04:05Z");
    expect(snapshot.beforeStart).toBe(false);
    expect(snapshot.lap).toBe(1);
  });
});
