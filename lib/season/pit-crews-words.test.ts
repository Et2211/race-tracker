import { describe, expect, it } from "vitest";
import { tenths } from "./pit-crews-words";

describe("pit crews in words", () => {
  it("writes seconds to a tenth", () => {
    expect(tenths(2.7)).toBe("2.7 s");
    expect(tenths(24.248)).toBe("24.2 s");
    expect(tenths(3)).toBe("3.0 s");
    expect(tenths(null)).toBe("–");
  });
});
