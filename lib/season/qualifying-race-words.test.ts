import { describe, expect, it } from "vitest";
import { averageChange, averagePlace } from "./qualifying-race-words";

describe("qualifying against the race in words", () => {
  it("writes average places and changes", () => {
    expect(averagePlace(4.25)).toBe("4.3");
    expect(averagePlace(null)).toBe("–");
    expect(averageChange(1.46)).toBe("+1.5");
    expect(averageChange(-0.34)).toBe("−0.3");
    expect(averageChange(0.04)).toBe("0.0");
    expect(averageChange(null)).toBe("–");
  });
});
