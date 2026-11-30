import { describe, expect, it } from "vitest";
import type { CatalogMeeting, CatalogSession } from "@/lib/session/catalog";
import { finalScoring, standingsFinal } from "./champion";

const session = (sessionKey: number, name: string, type: string): CatalogSession => ({ sessionKey, name, type, dateStart: "", dateEnd: "", available: true, upcoming: false, downloaded: true });
const meeting = (name: string, sessions: CatalogSession[], cancelled = false): CatalogMeeting => ({ meetingKey: sessions[0]?.sessionKey ?? 0, name, circuit: name, circuitKey: 1, dateStart: "", dateEnd: "", cancelled, sessions });

const season = [
  meeting("Qatar Grand Prix", [session(1, "Practice 1", "Practice"), session(2, "Sprint", "Race"), session(3, "Qualifying", "Qualifying"), session(4, "Race", "Race")]),
  meeting("Abu Dhabi Grand Prix", [session(5, "Practice 1", "Practice"), session(6, "Qualifying", "Qualifying"), session(7, "Race", "Race")]),
];

describe("standingsFinal", () => {
  it("is final only once the standings are after the last round's race", () => {
    expect(standingsFinal(season, { after: "Abu Dhabi Grand Prix Race" })).toBe(true);
    // The final race has run but its results are not in: the leader is not yet the champion.
    expect(standingsFinal(season, { after: "Qatar Grand Prix Race" })).toBe(false);
    expect(standingsFinal(season, null)).toBe(false);
  });

  it("skips a cancelled last round", () => {
    const cancelledFinal = [...season, meeting("Cancelled Grand Prix", [], true)];
    expect(finalScoring(cancelledFinal)?.meeting.name).toBe("Abu Dhabi Grand Prix");
    expect(standingsFinal(cancelledFinal, { after: "Abu Dhabi Grand Prix Race" })).toBe(true);
  });

  it("has no final session for a season with no races", () => {
    expect(finalScoring([])).toBeNull();
    expect(standingsFinal([], { after: "Anything" })).toBe(false);
  });
});
