/** A count with its sign: "+3", "−2" (a true minus), "0". */
export const signedCount = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0");

/** An average with its sign, one decimal: "+1.5", "−0.3", "0.0"; "–" with nothing to average. */
export const signedAverage = (total: number, count: number) => {
  if (count === 0) return "–";
  const average = Math.round((total / count) * 10) / 10;
  return average > 0 ? `+${average.toFixed(1)}` : average < 0 ? `−${Math.abs(average).toFixed(1)}` : "0.0";
};
