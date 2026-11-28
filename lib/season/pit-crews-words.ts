/** Seconds to a tenth: "2.7 s"; "–" with none. Stationary times come to a tenth, so no more is shown. */
export const tenths = (seconds: number | null) => (seconds === null ? "–" : `${seconds.toFixed(1)} s`);
