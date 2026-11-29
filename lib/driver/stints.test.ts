import { describe, expect, it } from "vitest";
import type { Lap, Stint } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { alignStints } from "./stints";

const stint = (driver: number, number: number, start: number, end: number | null, compound: string): Stint => ({ driver_number: driver, stint_number: number, lap_start: start, lap_end: end, compound, tyre_age_at_start: 0 });
const lap = (driver: number, number: number, out = false) => ({ driver_number: driver, lap_number: number, is_pit_out_lap: out }) as Lap;

describe("stints aligned to the out-lap", () => {
  it("moves a stint OpenF1 starts on the in-lap to the out-lap (2026 Australia: Russell in on 12, out on 13)", () => {
    const stints = [stint(63, 1, 1, 11, "MEDIUM"), stint(63, 2, 12, 58, "HARD")];
    const laps = [lap(63, 11), lap(63, 12), lap(63, 13, true), lap(63, 14)];
    expect(alignStints(stints, laps)).toEqual([stint(63, 1, 1, 12, "MEDIUM"), stint(63, 2, 13, 58, "HARD")]);
  });

  it("moves back-to-back stops, and leaves the first stint's start alone", () => {
    // Alonso, 2026 Australia: stints from 11 and 13, out-laps 12 and 14.
    const stints = [stint(14, 1, 1, 10, "MEDIUM"), stint(14, 2, 11, 12, "HARD"), stint(14, 3, 13, null, "HARD")];
    const laps = [lap(14, 1, true), lap(14, 12, true), lap(14, 14, true)];
    expect(alignStints(stints, laps).map((row) => [row.lap_start, row.lap_end])).toEqual([[1, 11], [12, 13], [14, null]]);
  });

  it("leaves a race OpenF1 already numbers from the out-lap as it is (2026 Madrid)", () => {
    const stints = fixture<Stint[]>("2026-madrid-race", "stints");
    expect(alignStints(stints, fixture<Lap[]>("2026-madrid-race", "laps"))).toBe(stints);
  });
});
