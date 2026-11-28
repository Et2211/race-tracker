import { describe, expect, it } from "vitest";
import { signedAverage, signedCount } from "./racecraft-words";

describe("racecraft in words", () => {
  it("signs counts and averages", () => {
    expect(signedCount(3)).toBe("+3");
    expect(signedCount(-2)).toBe("−2");
    expect(signedCount(0)).toBe("0");
    expect(signedAverage(7, 4)).toBe("+1.8");
    expect(signedAverage(-1, 3)).toBe("−0.3");
    expect(signedAverage(0, 2)).toBe("0.0");
    expect(signedAverage(0.01, 100)).toBe("0.0");
    expect(signedAverage(5, 0)).toBe("–");
  });
});
