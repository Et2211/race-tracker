import { FUEL_EFFECT } from "./tyre-wear";

const hundredths = (seconds: number) => {
  const rounded = Math.round(seconds * 100) / 100;
  return `${rounded < 0 ? "−" : ""}${Math.abs(rounded).toFixed(2)}`;
};

/**
 * Tyre wear a lap from a measured trend, as the range the fuel effect allows: "0.08–0.11 s";
 * "−0.01 to 0.02 s" when it starts below zero (a dash would read as a minus); "–" with none.
 */
export function wearRange(measured: number | null): string {
  if (measured === null) return "–";
  const low = measured + FUEL_EFFECT.low;
  const high = measured + FUEL_EFFECT.high;
  return Math.round(low * 100) < 0 ? `${hundredths(low)} to ${hundredths(high)} s` : `${hundredths(low)}–${hundredths(high)} s`;
}

/** A difference in seconds a lap to a hundredth, signed: "+0.02 s", "−0.01 s", "0.00 s". */
export function signedHundredths(seconds: number): string {
  const rounded = Math.round(seconds * 100) / 100;
  return rounded > 0 ? `+${rounded.toFixed(2)} s` : rounded < 0 ? `−${Math.abs(rounded).toFixed(2)} s` : "0.00 s";
}

/** A measured trend as timed: "+0.05 s a lap" (getting slower), "−0.02 s a lap" (getting quicker). */
export const measuredText = (seconds: number) => `${signedHundredths(seconds)} a lap`;

/** A small difference in seconds a lap to a thousandth, signed: "+0.012 s", "−0.004 s", "0.000 s". */
export function signedThousandths(seconds: number): string {
  const rounded = Math.round(seconds * 1000) / 1000;
  return rounded > 0 ? `+${rounded.toFixed(3)} s` : rounded < 0 ? `−${Math.abs(rounded).toFixed(3)} s` : "0.000 s";
}
