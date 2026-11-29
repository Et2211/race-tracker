import { describe, expect, it } from "vitest";
import shapes from "@/data/circuit-shapes.json";
import { circuitIn, type Catalog } from "@/lib/session/catalog";
import { loaderShape, randomShape } from "./loader-shapes";
import { pathPoints } from "./simplify";

describe("the circuits for the loading animation", () => {
  it("has one closed outline per circuit, inside the map's box", () => {
    expect(new Set(shapes.map((shape) => shape.circuitKey)).size).toBe(shapes.length);
    for (const shape of shapes) {
      const points = pathPoints(shape.path);
      expect(points.length, shape.name).toBeGreaterThan(20);
      expect(shape.path.endsWith("Z"), shape.name).toBe(true);
      for (const point of points) expect(point.x >= 0 && point.x <= 600 && point.y >= 0 && point.y <= 410, shape.name).toBe(true);
    }
  });

  it("finds a circuit by its key (Las Vegas: 152), none for one it doesn't have, and any one at random", () => {
    expect(loaderShape(152)?.name).toBe("Las Vegas");
    expect(loaderShape(9999)).toBeNull();
    expect(loaderShape(null)).toBeNull();
    expect(shapes.map((shape) => shape.circuitKey)).toContain(randomShape().circuitKey);
    // Never the one just shown, and over many picks, most circuits come up.
    const picks = Array.from({ length: 400 }, () => randomShape(152).circuitKey);
    expect(picks).not.toContain(152);
    expect(new Set(picks).size).toBeGreaterThan(20);
  });

  it("knows which circuit a session is at from the calendar", () => {
    const catalog = { meetings: [{ circuitKey: 153, sessions: [{ sessionKey: 11365 }, { sessionKey: 11369 }] }, { circuitKey: 14, sessions: [{ sessionKey: 11408 }] }] } as unknown as Catalog;
    expect(circuitIn(catalog, 11408)).toBe(14);
    expect(circuitIn(catalog, 11369)).toBe(153);
    expect(circuitIn(catalog, 1)).toBeNull();
  });
});
