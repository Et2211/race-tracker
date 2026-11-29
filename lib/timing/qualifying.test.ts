import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Lap, RaceControl, SessionResult } from "@/lib/openf1/types";
import { buildQualifying, deletedLaps, goingThrough } from "@/lib/timing/qualifying";

const read = <T,>(file: string) => JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/openf1", file), "utf8")) as T;

describe.each(["2026-madrid-qualifying", "2026-sao-paulo-qualifying"])("qualifying from %s", (slug) => {
  const laps = read<Lap[]>(`${slug}/laps.json`);
  const rc = read<RaceControl[]>(`${slug}/race_control.json`).sort((first, second) => Date.parse(first.date) - Date.parse(second.date));
  const result = read<SessionResult[]>(`${slug}/session_result.json`);
  const { phases } = buildQualifying(laps, rc);

  it("matches the official best time of every driver in every phase", () => {
    const mismatches: string[] = [];
    for (const sessionResult of result) {
      const official = sessionResult.duration as (number | null)[];
      official.forEach((time, index) => {
        const row = phases.find((phase) => phase.phase === index + 1)?.rows.find((row) => row.driver === sessionResult.driver_number);
        const mine = row?.lap ?? null;
        if ((time ?? null) !== mine && !(time !== null && mine !== null && Math.abs(time - mine) < 0.0005)) {
          mismatches.push(`#${sessionResult.driver_number} Q${index + 1}: official ${time} computed ${mine}`);
        }
      });
    }
    expect(mismatches).toEqual([]);
  });

  it("parses every deleted-lap message", () => {
    const messages = rc.filter((message) => /DELETED/.test(message.message) && !/REINSTATED/.test(message.message)).length;
    const reinstated = rc.filter((message) => /REINSTATED/.test(message.message)).length;
    expect(deletedLaps(rc).length).toBe(messages - reinstated);
  });

  it("draws the elimination line where the official result splits the phases (São Paulo: VER through to Q2 but no time there)", () => {
    const [q1, q2, q3] = [1, 2, 3].map((number) => phases.find((phase) => phase.phase === number)!);
    expect([q1.cutAfter, q2.cutAfter, q3.cutAfter]).toEqual([16, 10, null]);
    const officialTop = (count: number) => new Set(result.filter((entry) => typeof entry.position === "number" && entry.position <= count).map((entry) => entry.driver_number));
    const above = (phase: typeof q1) => new Set(phase.rows.slice(0, phase.cutAfter!).map((row) => row.driver));
    expect(above(q1)).toEqual(officialTop(16));
    expect(above(q2)).toEqual(officialTop(10));
  });

  it("draws the line while a phase runs, once enough drivers have a time to have one below it", () => {
    // The last start of Q1 (São Paulo's was stopped two minutes in and restarted later).
    const q1Start = Date.parse(rc.findLast((message) => message.message === "SESSION STARTED" && message.qualifying_phase === 1)!.date);
    const q1End = Date.parse(rc.find((message) => message.message === "SESSION FINISHED" && message.qualifying_phase === 1)!.date);
    const lapEnd = (lap: Lap) => Date.parse(lap.date_start!) + (lap.lap_duration ?? 0) * 1000;
    const timedBy = (time: number) => {
      const sofar = buildQualifying(laps.filter((lap) => lap.date_start && lapEnd(lap) <= time), rc.filter((message) => Date.parse(message.date) <= time), { entrants: 22, time });
      return sofar.phases[0];
    };
    // Early on, fewer than 16 timed: no line yet. By the end of Q1: under P16, before Q2 has begun.
    const early = timedBy(q1Start + 4 * 60_000);
    expect(early.rows.length).toBeLessThan(16);
    expect(early.cutAfter).toBeNull();
    const late = timedBy(q1End);
    expect(late.rows.length).toBeGreaterThanOrEqual(16);
    expect(late.cutAfter).toBe(16);
    // At the flag, laps begun before it still count: decided three minutes on.
    expect([early.decided, late.decided, timedBy(q1End + 3 * 60_000).decided]).toEqual([false, false, true]);
    expect(phases.every((phase) => phase.decided)).toBe(true);
  });
});

describe("places going through each phase", () => {
  it("are ten into Q3, and half the rest out of Q1", () => {
    expect([goingThrough(1, 22), goingThrough(2, 22), goingThrough(3, 22)]).toEqual([16, 10, null]);
    expect(goingThrough(1, 20)).toBe(15);
    expect(goingThrough(1, 24)).toBe(17);
    expect(goingThrough(1, 10)).toBeNull();
  });
});
