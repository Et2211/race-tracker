import { describe, expect, it } from "vitest";
import { decisionText } from "./stewards-words";

describe("stewards in words", () => {
  it("puts decisions in sentence case", () => {
    expect(decisionText("5 SECOND TIME PENALTY")).toBe("5 second time penalty");
    expect(decisionText("REPRIMAND (DRIVING)")).toBe("Reprimand (driving)");
  });
});
