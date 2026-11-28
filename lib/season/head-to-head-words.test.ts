import { describe, expect, it } from "vitest";
import type { DriverRef, QualifyingDuel, RaceDuel } from "./head-to-head";
import { paceCellText, paceGapText, qualifyingGapText, qualifyingResultText, raceResultText } from "./head-to-head-words";

const drivers: [DriverRef, DriverRef] = [{ number: 1, code: "NOR" }, { number: 81, code: "PIA" }];
const qualifying = (duel: Partial<QualifyingDuel>): QualifyingDuel => ({ round: 1, label: "A", ahead: 1, phase: 3, gap: 0.47, gapPct: 0.51, ...duel });
const race = (duel: Partial<RaceDuel>): RaceDuel => ({ round: 1, label: "A", ahead: 1, statuses: ["finished", "finished"], paceGap: 0.25, sharedLaps: 20, ...duel });

describe("head-to-head in words", () => {
  it("says who was quicker and by how much", () => {
    expect(qualifyingGapText(drivers, 0.47, 0.512)).toBe("NOR by 0.470 s (0.51%)");
    expect(qualifyingGapText(drivers, -0.006, -0.0065)).toBe("PIA by 0.006 s (0.01%)");
    expect(qualifyingGapText(drivers, 0.0001, 0)).toBe("level");
    expect(qualifyingGapText(drivers, null, null)).toBe("–");
    expect(paceGapText(drivers, 0.254)).toBe("NOR by 0.25 s a lap");
    expect(paceGapText(drivers, -1.1)).toBe("PIA by 1.10 s a lap");
    expect(paceGapText(drivers, null)).toBe("–");
  });

  it("names each round's result", () => {
    expect(qualifyingResultText(drivers, qualifying({}))).toBe("NOR by 0.470 s in Q3");
    expect(qualifyingResultText(drivers, qualifying({ ahead: 81, phase: 2, gap: -0.2 }))).toBe("PIA by 0.200 s in Q2");
    expect(qualifyingResultText(drivers, qualifying({ gap: 0.0002 }))).toBe("NOR, level in Q3");
    expect(paceCellText(drivers, -0.341)).toBe("PIA by 0.34 s");
    expect(paceCellText(drivers, null)).toBe("–");
    expect(qualifyingResultText(drivers, qualifying({ ahead: 81, phase: null, gap: null }))).toBe("PIA (no time to compare)");
    expect(raceResultText(drivers, race({}))).toBe("NOR");
    expect(raceResultText(drivers, race({ ahead: 81, statuses: ["retired", "finished"] }))).toBe("PIA (NOR retired)");
    expect(raceResultText(drivers, race({ ahead: 1, statuses: ["finished", "did not start"] }))).toBe("NOR (PIA didn't start)");
    expect(raceResultText(drivers, race({ ahead: null, statuses: ["retired", "retired"] }))).toBe("both retired");
    expect(raceResultText(drivers, race({ ahead: null, statuses: ["retired", "disqualified"] }))).toBe("neither finished");
  });
});
