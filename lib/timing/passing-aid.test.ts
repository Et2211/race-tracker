import { describe, expect, it } from "vitest";
import { passingAid } from "./passing-aid";

describe("passing aid", () => {
  it("names DRS until 2025 and Overtake Mode from 2026", () => {
    expect(passingAid(2025)).toBe("DRS");
    expect(passingAid(2026)).toBe("Overtake Mode");
  });
});
