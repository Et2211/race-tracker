import { describe, expect, it } from "vitest";
import type { Lap, SessionResult } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { gapStory, lineCrossings } from "./gaps";

// 2026 Spanish GP race.
const slug = "2026-madrid-race";
const laps = fixture<Lap[]>(slug, "laps");
const results = fixture<SessionResult[]>(slug, "session_result");
const crossings = lineCrossings(laps);
const at = (hms: string) => Date.parse(`2026-09-13T${hms}Z`);

describe("gaps at the line", () => {
  it("gives every finisher's official place, and the lead-lap gaps to within a tenth", () => {
    for (const sessionResult of results.filter((result) => result.position !== null)) {
      const last = gapStory(crossings, sessionResult.driver_number, at("15:00:00")).at(-1)!;
      expect(last.position, `#${sessionResult.driver_number}`).toBe(sessionResult.position);
      if (typeof sessionResult.gap_to_leader === "number") expect(Math.abs(last.toLeader - sessionResult.gap_to_leader), `#${sessionResult.driver_number}`).toBeLessThan(0.1);
    }
  });

  it("names the cars either side, consistent with each other", () => {
    const story = gapStory(crossings, 63, at("15:00:00"));
    for (const storyLap of story) {
      if (storyLap.ahead) {
        const theirs = gapStory(crossings, storyLap.ahead.driver, at("15:00:00")).find((gapLap) => gapLap.lap === storyLap.lap)!;
        expect(theirs.behind?.driver).toBe(63);
        expect(theirs.behind!.gap).toBeCloseTo(storyLap.ahead.gap, 6);
      }
    }
  });

  it("uses only crossings up to the replay time", () => {
    // Just after #12 finished lap 20, the car behind hadn't crossed yet.
    const crossed = crossings.get(20)!.find((crossing) => crossing.driver === 12)!.t;
    const story = gapStory(crossings, 12, crossed + 10);
    expect(story.at(-1)).toMatchObject({ lap: 20, behind: null });
    expect(story.every((gapLap) => gapLap.t <= crossed + 10)).toBe(true);
  });
});
