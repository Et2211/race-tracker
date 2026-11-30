import { afterEach, describe, expect, it, vi } from "vitest";

const load = async () => {
  vi.resetModules();
  return import("./clock");
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("clock", () => {
  it("is the real time when no preview is asked for", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_NOW", "");
    const clock = await load();
    expect(Math.abs(clock.now() - Date.now())).toBeLessThan(50);
    expect(clock.currentYear()).toBe(new Date().getUTCFullYear());
    expect(clock.previewing()).toBe(false);
  });

  it("moves to the preview time and keeps ticking from there", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_NOW", "2027-01-02T12:00:00Z");
    const clock = await load();
    const first = clock.now();
    expect(Math.abs(first - Date.parse("2027-01-02T12:00:00Z"))).toBeLessThan(50);
    expect(clock.currentYear()).toBe(2027);
    expect(clock.previewing()).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(clock.now()).toBeGreaterThan(first);
  });

  it("ignores the preview time in a production build", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_NOW", "2027-01-02T12:00:00Z");
    const clock = await load();
    expect(clock.previewing()).toBe(false);
    expect(clock.currentYear()).toBe(new Date().getUTCFullYear());
  });

  it("says so when the preview time is not a time", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_NOW", "after the final");
    const clock = await load();
    expect(() => clock.now()).toThrow(/not a time/);
  });
});
