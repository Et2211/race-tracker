import type { Tally } from "./undercut";

/** "3 of 7"; "–" when none were tried. */
export const tallyText = (tally: Tally) => (tally.tried ? `${tally.worked} of ${tally.tried}` : "–");

/** Seconds gained, signed, to a tenth: "+1.2 s", "−0.4 s"; "–" with none. */
export function gainedText(seconds: number | null): string {
  if (seconds === null) return "–";
  const rounded = Math.round(seconds * 10) / 10;
  return rounded > 0 ? `+${rounded.toFixed(1)} s` : rounded < 0 ? `−${Math.abs(rounded).toFixed(1)} s` : "0.0 s";
}
