import type { RaceStrategy } from "./strategy";

const LETTER: Record<string, string> = { SOFT: "S", MEDIUM: "M", HARD: "H", INTERMEDIATE: "I", WET: "W" };

/** Typical stint lengths in a race, by compound: "M 14 · H 38"; "–" with none. Halves (from an even count) round down. */
export const stintLengthsText = (lengths: RaceStrategy["stintLengths"]) =>
  lengths.length ? lengths.map((entry) => `${LETTER[entry.compound] ?? entry.compound.charAt(0)} ${Math.floor(entry.median)}`).join(" · ") : "–";

/** The same in full, with how many stints each is from: "Mediums: 14 laps typically, of 9 stints". */
export const stintLengthsTitle = (lengths: RaceStrategy["stintLengths"], name: (compound: string) => string) =>
  lengths.map((entry) => `${name(entry.compound)}: ${Math.floor(entry.median)} laps typically, of ${entry.count} stint${entry.count === 1 ? "" : "s"}`).join("; ");

