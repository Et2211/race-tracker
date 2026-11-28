import { describe, expect, it } from "vitest";
import type { CatalogSession } from "@/lib/session/catalog";
import { dateRange, mainSession, roundAction, roundsSummary, sessionChipState, shortSessionName, watchLabel } from "./calendar";

const session = (name: string, over: Partial<CatalogSession> = {}): CatalogSession => ({
  sessionKey: name.length,
  name,
  type: name.includes("Practice") ? "Practice" : name.includes("Qualifying") ? "Qualifying" : "Race",
  dateStart: "2026-09-13T13:00:00Z",
  dateEnd: "2026-09-13T15:00:00Z",
  available: false,
  upcoming: false,
  downloaded: false,
  ...over,
});

describe("the season calendar", () => {
  it("writes dates within and across months", () => {
    expect(dateRange("2026-09-11T10:00:00Z", "2026-09-13T15:00:00Z")).toBe("11–13 Sept");
    expect(dateRange("2026-10-30T10:00:00Z", "2026-11-01T15:00:00Z")).toBe("30 Oct – 1 Nov");
  });

  it("names sessions and buttons", () => {
    expect(shortSessionName("Sprint Qualifying")).toBe("Sprint quali");
    expect(shortSessionName("Practice 2")).toBe("FP2");
    expect(shortSessionName("Day 1")).toBe("Day 1");
    expect(watchLabel("Race")).toBe("Watch the race");
    expect(watchLabel("Practice 1")).toBe("Watch Practice 1");
  });

  it("offers a replay, the live view for half an hour after the end, or nothing", () => {
    const end = Date.parse("2026-09-13T15:00:00Z");
    expect(sessionChipState(session("Race", { available: true }), end)).toBe("replay");
    expect(sessionChipState(session("Race"), end + 29 * 60_000)).toBe("live");
    expect(sessionChipState(session("Race"), end + 31 * 60_000)).toBe("unavailable");
    expect(sessionChipState(session("Race", { upcoming: true }), end - 86_400_000)).toBe("unavailable");
  });

  it("opens the race once it is available, otherwise the latest available session", () => {
    const qualifying = session("Qualifying", { available: true });
    expect(mainSession({ sessions: [qualifying, session("Race")] })).toBe(qualifying);
    const race = session("Race", { available: true });
    expect(mainSession({ sessions: [race, qualifying] })).toBe(race);
    expect(roundAction({ sessions: [qualifying] })).toMatchObject({ kind: "watch", label: "Watch qualifying" });
    expect(roundAction({ sessions: [session("Race", { upcoming: true })] })).toEqual({ kind: "off", text: "Not run yet" });
    expect(roundAction({ sessions: [session("Race")] })).toEqual({ kind: "off", text: "Results not final yet" });
  });

  it("counts rounds and cancellations", () => {
    expect(roundsSummary([{ cancelled: false }, { cancelled: false }])).toBe("2 rounds");
    expect(roundsSummary([{ cancelled: false }, { cancelled: true }])).toBe("1 rounds · 1 cancelled");
  });
});
