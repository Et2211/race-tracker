import { describe, expect, it } from "vitest";
import { seasonHref, seasonView } from "./views";

describe("season page views", () => {
  it("reads the view from the address, car pace otherwise", () => {
    expect(seasonView("racecraft")).toBe("racecraft");
    expect(seasonView(["stewards", "pace"])).toBe("stewards");
    expect(seasonView(undefined)).toBe("pace");
    expect(seasonView("nonsense")).toBe("pace");
  });

  it("writes the address, leaving the default view out", () => {
    expect(seasonHref(2026, "pace")).toBe("/season/2026");
    expect(seasonHref(2025, "teammates")).toBe("/season/2025?view=teammates");
  });
});
