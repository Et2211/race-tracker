import { describe, expect, it } from "vitest";
import { endLabels, lineYAt, nearestLine } from "./pace-series";

const yForGap = (gap: number) => gap * 100;

describe("finding the line under the pointer", () => {
  it("follows a line between rounds, and leaves its gaps empty", () => {
    expect(lineYAt([0, 1, null, 2], 0.5, yForGap)).toBe(50);
    expect(lineYAt([0, 1, null, 2], 1.5, yForGap)).toBeNull();
    // Close to a round whose neighbour has no time: the point itself.
    expect(lineYAt([0, 1, null, 2], 1.2, yForGap)).toBe(100);
    expect(lineYAt([0, 1, null, 2], 2.9, yForGap)).toBe(200);
  });

  it("picks the nearest line within reach, and none beyond it", () => {
    const lines = [{ id: "a", gaps: [0.1, 0.1] }, { id: "b", gaps: [0.5, 0.5] }];
    expect(nearestLine(lines, 0.5, 14, yForGap, 8)?.id).toBe("a");
    expect(nearestLine(lines, 0.5, 46, yForGap, 8)?.id).toBe("b");
    expect(nearestLine(lines, 0.5, 30, yForGap, 8)).toBeNull();
  });
});

describe("names at the ends of the chosen lines", () => {
  it("sits each level with its last value, nudged apart where they would overlap", () => {
    const labels = endLabels([{ id: "b", gaps: [0.2, null] }, { id: "a", gaps: [0.1, 0.1] }, { id: "c", gaps: [0.5, 0.15] }], yForGap, 400, 14);
    expect(labels.map((label) => [label.line.id, label.y])).toEqual([["a", 10], ["c", 24], ["b", 38]]);
  });

  it("keeps the last above the bottom when many are chosen, moving the others up", () => {
    const labels = endLabels([{ id: "a", gaps: [0.9] }, { id: "b", gaps: [0.95] }, { id: "c", gaps: [1] }], yForGap, 100, 14);
    expect(labels.map((label) => [label.line.id, label.y])).toEqual([["a", 72], ["b", 86], ["c", 100]]);
  });
});
