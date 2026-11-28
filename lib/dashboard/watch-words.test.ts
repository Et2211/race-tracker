import { describe, expect, it } from "vitest";
import type { Battle } from "@/lib/timing/battles";
import { battleDetail, strategyNote, tyreText } from "./watch-words";

const battle = (overrides: Partial<Battle>): Battle => ({ ahead: 30, behind: 63, position: 8, gap: 0.8, rate: null, lap: 35, kind: "fight", lapsToFight: null, tyres: { ahead: null, behind: null }, strategy: null, ...overrides });

describe("worth watching in words", () => {
  it("describes the gap", () => {
    expect(battleDetail(battle({}), 2026)).toMatch(/^0\.8 s apart, within .+ range$/);
    expect(battleDetail(battle({ kind: "catching", gap: 2.4, rate: -0.4, lapsToFight: 4 }), 2026)).toBe("2.4 s back, closing 0.4 s a lap: within a second in about 4 laps");
    expect(battleDetail(battle({ kind: "catching", gap: 1.3, rate: -0.5, lapsToFight: 1 }), 2026)).toBe("1.3 s back, closing 0.5 s a lap: within a second in about 1 lap");
    expect(battleDetail(battle({ kind: "close", gap: 1.6, rate: -0.2 }), 2026)).toBe("1.6 s apart, closing 0.2 s a lap");
    expect(battleDetail(battle({ kind: "close", gap: 1.6, rate: 0.1 }), 2026)).toBe("1.6 s apart");
  });

  it("describes tyres", () => {
    expect(tyreText(null)).toBe("tyres not known");
    expect(tyreText({ compound: "MEDIUM", age: 12, stops: 1, wet: false })).toBe("mediums, 12 laps old");
    expect(tyreText({ compound: "HARD", age: 1, stops: 1, wet: false })).toBe("hards, 1 lap old");
    expect(tyreText({ compound: "HYPERSOFT", age: null, stops: 0, wet: false })).toBe("hypersoft");
    expect(tyreText({ compound: null, age: null, stops: 0, wet: false })).toBe("unknown tyres");
  });

  it("explains a strategy pair", () => {
    const name = (driver: number) => `#${driver}`;
    expect(strategyNote(battle({}), name)).toBeNull();
    expect(strategyNote(battle({ strategy: { fresher: "behind", ageGap: -28, stopsAhead: 0, stopsBehind: 1 } }), name)).toBe("Not a straight fight: #63 is on tyres 28 laps fresher; #30 has not stopped yet.");
  });
});
