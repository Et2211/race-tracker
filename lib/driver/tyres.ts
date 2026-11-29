import type { Stint } from "@/lib/openf1/types";

/** Tyre compounds as F1 shows them: names, and the colours of the sidewall markings. */
export const COMPOUND_NAME: Record<string, string> = { SOFT: "Softs", MEDIUM: "Mediums", HARD: "Hards", INTERMEDIATE: "Inters", WET: "Wets" };
export const COMPOUND_COLOUR: Record<string, string> = { SOFT: "#ff3b30", MEDIUM: "#ffd60a", HARD: "#e8eaed", INTERMEDIATE: "#2fd07a", WET: "#38bdf8" };
export const compoundName = (compound: string | null) => (compound ? (COMPOUND_NAME[compound] ?? compound) : "?");
const COMPOUND_LETTER: Record<string, string> = { SOFT: "S", MEDIUM: "M", HARD: "H", INTERMEDIATE: "I", WET: "W" };
/** A compound's letter, as on the tyre: "S", "M", "H", "I", "W"; "?" when not known. */
export const compoundLetter = (compound: string | null) => (compound ? (COMPOUND_LETTER[compound] ?? compound.charAt(0)) : "?");
export const compoundColour = (compound: string | null) => (compound ? (COMPOUND_COLOUR[compound] ?? "var(--muted)") : "var(--border-strong)");

/**
 * A driver's tyres at a lap: compound, age (which lap of the set's life this is, the lap in progress
 * counted: 1 on a new set's first lap, more for a set that had done laps before), stops so far, and
 * whether they've used intermediates or wets.
 */
export type TyreState = { compound: string | null; age: number | null; stops: number; wet: boolean };

/** Tyres a driver is on during `lap`, and how many stops they have made by then. */
export function tyreState(stints: Stint[], driver: number, lap: number): TyreState | null {
  const started = stints
    .filter((stint) => stint.driver_number === driver && stint.lap_start !== null && stint.lap_start <= lap)
    .sort((first, second) => first.stint_number - second.stint_number);
  const current = started.at(-1);
  if (!current) return null;
  const age = current.tyre_age_at_start === null ? null : current.tyre_age_at_start + (lap - current.lap_start!) + 1;
  const wet = started.some((stint) => stint.compound === "INTERMEDIATE" || stint.compound === "WET");
  return { compound: current.compound, age, stops: started.length - 1, wet };
}
