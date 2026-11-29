import shapes from "@/data/circuit-shapes.json";

/**
 * A circuit for the loading animation: a simplified outline in the track map's 600 × 410 box,
 * with its start line. Made by `npm run circuit-shapes` from the outlines the app stores.
 */
export type LoaderShape = { circuitKey: number; name: string; path: string; startX: number; startY: number };

const ALL: LoaderShape[] = shapes;

/** The circuit's outline, or null for one not in the set (new to the calendar). */
export const loaderShape = (circuitKey: number | null | undefined): LoaderShape | null => ALL.find((shape) => shape.circuitKey === circuitKey) ?? null;

/** Any circuit but `except` (the one just shown), for a page that isn't about one. */
export function randomShape(except: number | null = null): LoaderShape {
  const choices = ALL.filter((shape) => shape.circuitKey !== except);
  return choices[Math.floor(Math.random() * choices.length)];
}
