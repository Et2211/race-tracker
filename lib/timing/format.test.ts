import { describe, expect, it } from "vitest";
import { formatCountdown } from "./format";

describe("formatCountdown", () => {
  it("rounds up, as session clocks do, and shows hours only from an hour", () => {
    expect(formatCountdown(0)).toBe("0:00");
    expect(formatCountdown(-500)).toBe("0:00");
    expect(formatCountdown(10_001)).toBe("0:11");
    expect(formatCountdown(18 * 60_000)).toBe("18:00");
    expect(formatCountdown(3600_000)).toBe("1:00:00");
    expect(formatCountdown(3725_000)).toBe("1:02:05");
  });
});
