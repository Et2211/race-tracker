import { describe, expect, it } from "vitest";
import { signedTenths, tenths } from "./pit-crews-words";

describe("pit crews in words", () => {
  it("writes seconds to a tenth", () => {
    expect(tenths(2.7)).toBe("2.7 s");
    expect(tenths(24.248)).toBe("24.2 s");
    expect(tenths(3)).toBe("3.0 s");
    expect(tenths(null)).toBe("–");
    expect(signedTenths(0.36)).toBe("+0.4 s");
    expect(signedTenths(-0.24)).toBe("−0.2 s");
    expect(signedTenths(0.02)).toBe("0.0 s");
    expect(signedTenths(null)).toBe("–");
  });
});
