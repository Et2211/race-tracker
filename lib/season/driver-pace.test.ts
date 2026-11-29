import { describe, expect, it } from "vitest";
import type { QualifyingDigest } from "./car-pace";
import { driverPace } from "./driver-pace";

const digest = (times: [number, string, string, number | null][]): QualifyingDigest => ({
  version: 2,
  sessionKey: 1,
  meetingKey: 1,
  date: "2026-01-01",
  drivers: times.map(([number, code, team, best]) => ({ number, code, team, colour: "#fff", best, position: best === null ? null : 1, phases: [best, null, null] })),
});

describe("driver pace through a season", () => {
  const rounds = [
    { digest: digest([[1, "NOR", "McLaren", 80], [81, "PIA", "McLaren", 80.4], [12, "ANT", "Mercedes", 80.8]]) },
    { digest: digest([[1, "NOR", "McLaren", 90.9], [81, "PIA", "McLaren", 90], [12, "ANT", "Mercedes", 90.45]]) },
    { digest: null },
    { digest: digest([[1, "NOR", "McLaren", 70], [81, "PIA", "McLaren", 70.7], [12, "ANT", "Mercedes", null], [43, "COL", "Alpine", 69.3]]) },
  ];
  const pace = driverPace(rounds);

  it("measures each driver against the fastest car of the round, leaving gaps where there is no time", () => {
    const norris = pace.drivers.find((driver) => driver.code === "NOR")!;
    expect(norris.gaps.map((gap) => (gap === null ? null : Number(gap.toFixed(3))))).toEqual([0, 1, null, 1.01]);
    expect(norris.fastest).toBe(1);
    expect(norris.rounds).toBe(3);
    expect(pace.drivers.find((driver) => driver.code === "ANT")!.gaps[3]).toBeNull();
  });

  it("ranks drivers with at least three times by their median, then the rest", () => {
    expect(pace.drivers.map((driver) => driver.code)).toEqual(["PIA", "NOR", "ANT", "COL"]);
    expect(pace.drivers.find((driver) => driver.code === "COL")).toMatchObject({ rounds: 1, median: 0, fastest: 1 });
  });
});
