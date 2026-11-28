import { describe, expect, it } from "vitest";
import type { Lap, PositionRow } from "@/lib/openf1/types";
import { fixture, raceControl } from "@/test/fixtures";
import { jumpTargets, lapStarts } from "./timeline";

describe("jump targets", () => {
  it("gives every race lap, in order, starting when the leader crosses the line", () => {
    const laps = fixture<Lap[]>("2026-madrid-race", "laps");
    const positions = fixture<PositionRow[]>("2026-madrid-race", "position").sort((first, second) => Date.parse(first.date) - Date.parse(second.date));
    const starts = [...lapStarts(laps)].sort((first, second) => first[0] - second[0]);
    expect(starts).toHaveLength(57);
    for (let index = 1; index < starts.length; index++) expect(starts[index][1]).toBeGreaterThan(starts[index - 1][1]);
    // The first car across the line is the leader by the position feed.
    for (const [lapNumber, time] of starts) {
      const first = laps.find((lap) => lap.lap_number === lapNumber && lap.date_start && Date.parse(lap.date_start) === time)!;
      const leader = positions.filter((position) => position.position === 1 && Date.parse(position.date) <= time + 2000).at(-1);
      expect(leader?.driver_number, `lap ${lapNumber}`).toBe(first.driver_number);
    }
  });

  it("gives the first start of each qualifying phase, ignoring restarts after red flags", () => {
    const rc = raceControl("2026-sao-paulo-qualifying");
    const targets = jumpTargets("qualifying", [], rc, "Qualifying");
    expect(targets.map((target) => [target.label, new Date(target.t).toISOString()])).toEqual([
      ["Q1", "2026-11-07T18:00:00.145Z"],
      ["Q2", "2026-11-07T19:49:00.136Z"],
      ["Q3", "2026-11-07T20:14:00.131Z"],
    ]);
  });
});
