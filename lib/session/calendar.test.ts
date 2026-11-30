import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { droppedSessions } = await import("./calendar");

const now = Date.parse("2026-12-01T06:00:00Z");
const row = (session_key: number, date_start: string) => ({ session_key, date_start });

describe("droppedSessions", () => {
  it("removes sessions to come that OpenF1 no longer lists (provisional keys replaced)", () => {
    const stored = [row(92713101, "2027-03-12T08:00:00Z"), row(92713105, "2027-03-14T11:00:00Z"), row(11800, "2027-03-12T08:00:00Z")];
    expect(droppedSessions(stored, [11800], now)).toEqual([92713101, 92713105]);
  });

  it("keeps every listed session", () => {
    expect(droppedSessions([row(1, "2027-03-12T08:00:00Z")], [1], now)).toEqual([]);
  });

  it("never removes a session that has started, listed or not", () => {
    expect(droppedSessions([row(11369, "2026-09-13T13:00:00Z")], [], now)).toEqual([]);
  });
});
