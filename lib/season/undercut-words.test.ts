import { describe, expect, it } from "vitest";
import { gainedText, tallyText } from "./undercut-words";

describe("undercuts in words", () => {
  it("says how many worked, and the time gained", () => {
    expect(tallyText({ tried: 7, worked: 3 })).toBe("3 of 7");
    expect(tallyText({ tried: 0, worked: 0 })).toBe("–");
    expect(gainedText(1.24)).toBe("+1.2 s");
    expect(gainedText(-0.36)).toBe("−0.4 s");
    expect(gainedText(null)).toBe("–");
  });
});
