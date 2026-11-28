import { describe, expect, it } from "vitest";
import type { Driver, SessionResult } from "@/lib/openf1/types";
import { fixture, raceControl } from "@/test/fixtures";
import { incidentKey, penaltyDecision, stewards, stewardsDigest, type StewardsDigest } from "./stewards";

const digestOf = (slug: string, kind: StewardsDigest["kind"]) =>
  stewardsDigest(fixture<{ session_key: number }>(slug, "session"), kind, fixture<Driver[]>(slug, "drivers"), fixture<SessionResult[]>(slug, "session_result"), raceControl(slug));

describe("reading race control", () => {
  it("keys an incident by its clock stamp, typos included, else by its wording", () => {
    expect(incidentKey("TURN 5 INCIDENT INVOLVING CAR 22 (TSU) NOTED (15:23:41)")).toBe("15:23:41");
    expect(incidentKey("UPDATE: TURN 5 INCIDENT INVOLVING CARS 11 (PER) AND 22 (TSU) NOTED (15:23:41)")).toBe("15:23:41");
    expect(incidentKey("INCIDENT INVOLVING CAR 81 (PIA) NOTED - YELLOW FLAG INFRINGEMENT (15:12::25)")).toBe("15:12:25");
    const q1 = "FIA STEWARDS: Q1 INCIDENT INVOLVING CARS 81 (PIA), 63 (RUS) AND 77 (BOT) NOTED - FAILING TO FOLLOW RACE DIRECTORS INSTRUCTIONS - MAXIMUM DELTA TIME";
    const q2 = "FIA STEWARDS: Q2 INCIDENT INVOLVING CARS 81 (PIA), 10 (GAS) AND 5 (BOR) NOTED - FAILING TO FOLLOW RACE DIRECTORS INSTRUCTIONS - MAXIMUM DELTA TIME";
    expect(incidentKey(q1)).not.toBe(incidentKey(q2));
    expect(incidentKey(q1)).toBe("Q1 INCIDENT - FAILING TO FOLLOW RACE DIRECTORS INSTRUCTIONS - MAXIMUM DELTA TIME");
  });

  it("reads a decision, but not the message that it was served", () => {
    expect(penaltyDecision("FIA STEWARDS: 5 SECOND TIME PENALTY FOR CAR 55 (SAI) (15:23:42)")).toBe("5 SECOND TIME PENALTY");
    expect(penaltyDecision("FIA STEWARDS: REPRIMAND (DRIVING) FOR CAR 87 (BEA) - REVERSING IN THE PIT LANE (14:59:59)")).toBe("REPRIMAND (DRIVING)");
    expect(penaltyDecision("FIA STEWARDS: PENALTY SERVED - 5 SECOND TIME PENALTY FOR CAR 55 (SAI) (15:23:42)")).toBeNull();
    expect(penaltyDecision("TURN 5 INCIDENT INVOLVING CARS 55 (SAI) AND 14 (ALO) NOTED (15:23:42)")).toBeNull();
  });
});

describe("a race's stewards' record (2026 Madrid)", () => {
  const madrid = digestOf("2026-madrid-race", "race");
  const entry = (number: number) => madrid.drivers.find((driver) => driver.number === number)!;

  it("counts an incident once, with its outcome, and a penalty once", () => {
    // Sainz: a collision cleared, then the Alonso incident: under investigation, 5 s, served.
    expect(entry(55)).toMatchObject({ incidents: 2, cleared: 1, penalised: 1, penalties: ["5 SECOND TIME PENALTY"] });
    // Alonso was in the same incident, with no decision against him.
    expect(entry(14)).toMatchObject({ incidents: 1, cleared: 0, penalised: 0, penalties: [] });
    // Tsunoda: noted, then an update adding Perez, then cleared for both: one incident each.
    expect(entry(22)).toMatchObject({ incidents: 2, cleared: 2 });
    expect(entry(11)).toMatchObject({ incidents: 1, cleared: 1 });
  });

  it("counts deleted laps once each, and black and white flags", () => {
    // Hamilton: laps 4 and 5 were each announced twice (two corners), then lap 6.
    expect(entry(44)).toMatchObject({ deletedLaps: 3, warnings: 1 });
  });
});

describe("a season's stewards' record", () => {
  const season = stewards([
    { round: 1, label: "Madring", qualifying: digestOf("2026-madrid-qualifying", "qualifying"), race: digestOf("2026-madrid-race", "race") },
    { round: 2, label: "Interlagos", qualifying: digestOf("2026-sao-paulo-qualifying", "qualifying"), race: digestOf("2026-sao-paulo-race", "race") },
  ]);

  it("lists every penalty decision with where it came, and none of the 'penalty served' messages", () => {
    // The four sessions' race control has exactly these five decisions (and three "served" messages).
    expect(season.penalties).toEqual([
      { round: 1, label: "Madring", kind: "race", code: "GAS", decision: "5 SECOND TIME PENALTY" },
      { round: 1, label: "Madring", kind: "race", code: "SAI", decision: "5 SECOND TIME PENALTY" },
      { round: 2, label: "Interlagos", kind: "qualifying", code: "BEA", decision: "REPRIMAND (DRIVING)" },
      { round: 2, label: "Interlagos", kind: "race", code: "ALB", decision: "5 SECOND TIME PENALTY" },
      { round: 2, label: "Interlagos", kind: "race", code: "HUL", decision: "10 SECOND TIME PENALTY" },
    ]);
  });

  it("adds drivers up into teams, most penalties first", () => {
    const sum = (key: "penalties" | "incidents") => season.drivers.reduce((total, driver) => total + driver[key], 0);
    expect(season.teams.reduce((total, team) => total + team.penalties, 0)).toBe(sum("penalties"));
    expect(season.teams.reduce((total, team) => total + team.incidents, 0)).toBe(sum("incidents"));
    expect(season.drivers[0].penalties).toBeGreaterThanOrEqual(season.drivers[1].penalties);
    const hamilton = season.drivers.find((driver) => driver.code === "HAM")!;
    expect(hamilton.deletedLaps.race).toBeGreaterThanOrEqual(3);
  });
});
