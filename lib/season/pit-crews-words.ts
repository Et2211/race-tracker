/** Seconds to a tenth: "2.7 s"; "–" with none. Stationary times come to a tenth, so no more is shown. */
export const tenths = (seconds: number | null) => (seconds === null ? "–" : `${seconds.toFixed(1)} s`);

/** A difference in seconds to a tenth, with its sign: "+0.4 s", "−0.2 s", "0.0 s"; "–" with none. */
export const signedTenths = (seconds: number | null) => {
  if (seconds === null) return "–";
  const rounded = Math.round(seconds * 10) / 10;
  return rounded > 0 ? `+${rounded.toFixed(1)} s` : rounded < 0 ? `−${Math.abs(rounded).toFixed(1)} s` : "0.0 s";
};
