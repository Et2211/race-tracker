import { describe, expect, it } from "vitest";
import type { Stint } from "@/lib/openf1/types";
import { fixture } from "@/test/fixtures";
import { tyreState } from "./tyres";

describe("tyre state", () => {
  it("works out tyres and stops from the stints", () => {
    const stints = fixture<Stint[]>("2026-madrid-race", "stints");
    // #16 ran hards from the start to lap 48, then softs from lap 49.
    expect(tyreState(stints, 16, 30)).toEqual({ compound: "HARD", age: 29, stops: 0, wet: false });
    expect(tyreState(stints, 16, 52)).toEqual({ compound: "SOFT", age: 3, stops: 1, wet: false });
  });
});
