import { describe, expect, it } from "vitest";
import { paceScale, positionScale, scaleFraction, totalScale } from "./round-scale";

describe("round chart scales", () => {
  it("puts the fastest car at the top, and a wet round at the bottom", () => {
    const scale = paceScale(2);
    expect(scaleFraction(scale, 0)).toBe(0);
    expect(scaleFraction(scale, 1)).toBe(0.5);
    expect(scaleFraction(scale, 9)).toBe(1);
    expect(scale.valueText(0)).toBe("fastest");
  });

  it("puts P1 at the top", () => {
    const scale = positionScale(22, "finishing place");
    expect(scaleFraction(scale, 1)).toBe(0);
    expect(scaleFraction(scale, 22)).toBe(1);
    expect(scale.ticks).toEqual([1, 5, 10, 15, 20]);
    expect(scale.valueText(null)).toBe("–");
  });

  it("takes in zero for a running total, with a zero line when it goes below", () => {
    const scale = totalScale([-3, 12], "net passes", true);
    expect([scale.top, scale.bottom]).toEqual([15, -5]);
    expect(scale.zeroLine).toBe(true);
    expect(scale.valueText(4)).toBe("+4");
    expect(totalScale([0, 3], "penalties")).toMatchObject({ top: 3, bottom: 0, zeroLine: false });
  });
});
