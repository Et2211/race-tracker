import { describe, expect, it } from "vitest";
import type { Lap, PositionRow, SessionResult } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { positionHistory, positionHistoryUpTo } from "./position-history";

describe.each(["2026-madrid-race", "2026-sao-paulo-race"])("position history from %s", (slug) => {
  const laps = fixture<Lap[]>(slug, "laps");
  const positions = fixture<PositionRow[]>(slug, "position").sort((first, second) => Date.parse(first.date) - Date.parse(second.date));
  const result = fixture<SessionResult[]>(slug, "session_result");
  const history = positionHistory(laps, positions);

  it("starts every driver on the grid, and has one point per lap after", () => {
    expect(history.length).toBeGreaterThan(15);
    for (const entry of history) {
      expect(entry.points[0].lap).toBe(0);
      const lapNumbers = entry.points.map((point) => point.lap);
      expect(new Set(lapNumbers).size).toBe(lapNumbers.length);
      expect(lapNumbers).toEqual([...lapNumbers].sort((first, second) => first - second));
    }
  });

  it("puts one car in each place on the grid and at the end of a lap everyone has completed", () => {
    const grid = history.map((entry) => entry.points[0].position).sort((first, second) => first - second);
    expect(new Set(grid).size).toBeGreaterThan(grid.length - 3); // a pit lane start may share a place in the feed
    const everyone = Math.min(...history.map((entry) => entry.points.at(-1)!.lap));
    const places = history.map((entry) => entry.points.find((point) => point.lap === everyone)!.position);
    expect(Math.min(...places)).toBe(1);
    expect(Math.max(...places)).toBeLessThanOrEqual(history.length);
  });

  it("ends the winner in first place", () => {
    const winner = result.find((sessionResult) => sessionResult.position === 1)!.driver_number;
    expect(history.find((entry) => entry.driver === winner)!.points.at(-1)!.position).toBe(1);
  });

  it("shows nothing later than the time asked for", () => {
    const some = history[0].points[3].t;
    const early = positionHistoryUpTo(history, some);
    for (const entry of early) for (const point of entry.points) expect(point.t).toBeLessThanOrEqual(some);
    expect(positionHistoryUpTo(history, -Infinity)).toEqual([]);
  });
});
