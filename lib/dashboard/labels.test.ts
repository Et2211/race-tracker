import { describe, expect, it } from "vitest";
import { currentTarget, lapPillText, qualifyingPrefix, scrubberText } from "./labels";

const targets = [{ label: "Q1", t: 100_000 }, { label: "Q2", t: 1_000_000 }, { label: "Q3", t: 2_000_000 }];

describe("dashboard labels", () => {
  it("names the qualifying prefix", () => {
    expect(qualifyingPrefix("Sprint Qualifying")).toBe("SQ");
    expect(qualifyingPrefix("Qualifying")).toBe("Q");
  });

  it("finds the phase being shown, counting a phase from just before it starts", () => {
    expect(currentTarget(targets, "qualifying", 50_000)).toBeUndefined();
    expect(currentTarget(targets, "qualifying", 990_000)?.label).toBe("Q2");
    expect(currentTarget(targets, "race", 990_000)?.label).toBe("Q1");
    expect(currentTarget(targets, "race", 3_000_000)?.label).toBe("Q3");
  });

  it("writes the lap pill", () => {
    const pill = (values: Omit<Parameters<typeof lapPillText>[0], "start" | "time"> & Partial<Parameters<typeof lapPillText>[0]>) => lapPillText({ start: null, time: 0, ...values });
    expect(pill({ beforeStart: true, lap: 0, live: false, totalLaps: 57 })).toBe("Before the start · grid and formation lap");
    expect(pill({ beforeStart: true, start: { kind: "countdown", to: "formation", at: 252_000, extra: 0 }, lap: 0, live: false, totalLaps: 57 })).toBe("Formation lap in 4:12");
    expect(pill({ beforeStart: false, lap: 12, live: false, totalLaps: 57 })).toBe("Lap 12 / 57");
    expect(pill({ beforeStart: false, lap: 12, live: false, totalLaps: null })).toBe("Lap 12 / ?");
    expect(pill({ beforeStart: false, lap: 12, live: true, totalLaps: 57 })).toBe("Lap 12 / 57"); // the planned total
    expect(pill({ beforeStart: false, lap: 12, live: true, totalLaps: null })).toBe("Lap 12");
    expect(pill({ beforeStart: false, lap: 58, live: true, totalLaps: 57 })).toBe("Lap 58"); // past the plan: say no total
  });

  it("writes the scrubber's spoken position to the nearest 10 s", () => {
    const time = Date.parse("2026-09-13T13:12:27Z");
    expect(scrubberText({ kind: "race", beforeStart: false, lap: 5, sessionName: "Race", targetLabel: "Lap 5", time })).toBe("lap 5, 13:12:20 UTC");
    expect(scrubberText({ kind: "race", beforeStart: false, lap: 5, totalLaps: 57, sessionName: "Race", targetLabel: "Lap 5", time })).toBe("lap 5 of 57, 13:12:20 UTC");
    expect(scrubberText({ kind: "race", beforeStart: true, lap: 0, sessionName: "Race", targetLabel: undefined, time })).toBe("before the start, 13:12:20 UTC");
    expect(scrubberText({ kind: "practice", beforeStart: false, lap: 0, sessionName: "Practice 1", targetLabel: undefined, time })).toBe("Practice 1, 13:12:20 UTC");
    expect(scrubberText({ kind: "qualifying", beforeStart: false, lap: 0, sessionName: "Qualifying", targetLabel: "Q2", time })).toBe("Q2, 13:12:20 UTC");
  });
});
