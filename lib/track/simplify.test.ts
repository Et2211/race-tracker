import { describe, expect, it } from "vitest";
import { pathPoints, simplify } from "./simplify";

describe("simplifying a line", () => {
  it("drops points that barely leave a straight line, and keeps corners", () => {
    const line = [{ x: 0, y: 0 }, { x: 5, y: 0.2 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 10.1, y: 8 }, { x: 10, y: 10 }];
    expect(simplify(line, 0.5)).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
    // A tighter tolerance keeps the slight bump on the first straight.
    expect(simplify(line, 0.1)).toEqual([{ x: 0, y: 0 }, { x: 5, y: 0.2 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
  });

  it("reads the points of a path", () => {
    expect(pathPoints("M1 2 L3.5 4 L-5 6 Z")).toEqual([{ x: 1, y: 2 }, { x: 3.5, y: 4 }, { x: -5, y: 6 }]);
  });
});
