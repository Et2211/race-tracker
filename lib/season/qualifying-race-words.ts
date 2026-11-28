/** An average place, one decimal: "4.5"; "–" with nothing to average. */
export const averagePlace = (average: number | null) => (average === null ? "–" : average.toFixed(1));

/** An average change in places with its sign, one decimal: "+1.5", "−0.3", "0.0"; "–" with nothing to average. */
export const averageChange = (average: number | null) => {
  if (average === null) return "–";
  const rounded = Math.round(average * 10) / 10;
  return rounded > 0 ? `+${rounded.toFixed(1)}` : rounded < 0 ? `−${Math.abs(rounded).toFixed(1)}` : "0.0";
};
