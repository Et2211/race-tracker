import { describe, expect, it } from "vitest";
import { brakeDistance, difference, lapOptionLabel, lapTimeTick, ordinal, plural, signedSeconds, speedText, trendText } from "./words";

describe("driver focus in words", () => {
  it("counts", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th"]);
    expect(plural(1, "lap")).toBe("1 lap");
    expect(plural(0, "stop")).toBe("0 stops");
  });

  it("writes trends and axis labels", () => {
    expect(trendText(null)).toBe("–");
    expect(trendText(0.004)).toBe("0.00 s/lap");
    expect(trendText(0.123)).toBe("+0.12 s/lap");
    expect(trendText(-0.05)).toBe("−0.05 s/lap");
    expect(lapTimeTick(90)).toBe("1:30");
    expect(lapTimeTick(90.5)).toBe("1:30.5");
    expect(lapTimeTick(65)).toBe("1:05");
  });

  it("writes corners", () => {
    expect(signedSeconds(0.123)).toBe("+0.12 s");
    expect(signedSeconds(-0.3)).toBe("−0.30 s");
    expect(brakeDistance(null)).toBe("–");
    expect(brakeDistance(3)).toBe("at the turn");
    expect(brakeDistance(112.4)).toBe("112 m");
    expect(speedText(null)).toBe("–");
    expect(speedText(287)).toBe("287");
  });

  it("labels laps and differences", () => {
    const lap = { driver: 1, lap: 12, time: 91.824, sectors: [null, null, null] as [null, null, null], start: 0, deleted: true, note: "out" as const };
    expect(lapOptionLabel(lap)).toBe("L12 · 1:31.824 · deleted · out-lap");
    expect(lapOptionLabel({ ...lap, deleted: false, note: null })).toBe("L12 · 1:31.824");
    const formatSeconds = (seconds: number) => `${seconds.toFixed(3)} s`;
    expect(difference(91.2, 91.5, formatSeconds)).toBe("−0.300 s");
    expect(difference(91.5, 91.2, formatSeconds)).toBe("+0.300 s");
    expect(difference(90, 90, formatSeconds)).toBe("0.000 s");
    expect(difference(null, 90, formatSeconds)).toBe("–");
  });
});
