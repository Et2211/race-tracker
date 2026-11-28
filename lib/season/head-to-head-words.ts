import type { DriverRef, QualifyingDuel, RaceDuel } from "./head-to-head";

/** Gaps within this are shown as level. */
const LEVEL_S = 0.0005;

const codeOf = (drivers: [DriverRef, DriverRef], number: number | null) => drivers.find((driver) => driver.number === number)?.code ?? "–";

/** "NOR by 0.470 s (0.51%)", "level", or "–" with no gap. Positive gaps favour the first driver. */
export function qualifyingGapText(drivers: [DriverRef, DriverRef], gap: number | null, gapPct: number | null): string {
  if (gap === null) return "–";
  if (Math.abs(gap) < LEVEL_S) return "level";
  const leader = gap > 0 ? drivers[0] : drivers[1];
  return `${leader.code} by ${Math.abs(gap).toFixed(3)} s${gapPct === null ? "" : ` (${Math.abs(gapPct).toFixed(2)}%)`}`;
}

/** "NOR by 0.25 s a lap", "level", or "–". Positive gaps favour the first driver. */
export function paceGapText(drivers: [DriverRef, DriverRef], gap: number | null): string {
  if (gap === null) return "–";
  if (Math.abs(gap) < 0.005) return "level";
  return `${(gap > 0 ? drivers[0] : drivers[1]).code} by ${Math.abs(gap).toFixed(2)} s a lap`;
}

/** One round's qualifying: "NOR by 0.470 s in Q3", "NOR, level in Q3", "PIA (no time to compare)", "–". */
export function qualifyingResultText(drivers: [DriverRef, DriverRef], duel: QualifyingDuel): string {
  if (duel.ahead === null) return "–";
  if (duel.phase === null || duel.gap === null) return `${codeOf(drivers, duel.ahead)} (no time to compare)`;
  if (Math.abs(duel.gap) < LEVEL_S) return `${codeOf(drivers, duel.ahead)}, level in Q${duel.phase}`;
  return `${(duel.gap > 0 ? drivers[0] : drivers[1]).code} by ${Math.abs(duel.gap).toFixed(3)} s in Q${duel.phase}`;
}

/** One race's pace gap, for a table headed "a lap": "NOR by 0.25 s", "level", "–". */
export function paceCellText(drivers: [DriverRef, DriverRef], gap: number | null): string {
  if (gap === null) return "–";
  if (Math.abs(gap) < 0.005) return "level";
  return `${(gap > 0 ? drivers[0] : drivers[1]).code} by ${Math.abs(gap).toFixed(2)} s`;
}

/** "NOR", "LEC (HAM retired)", "both retired", "–". */
export function raceResultText(drivers: [DriverRef, DriverRef], duel: RaceDuel): string {
  const [firstStatus, secondStatus] = duel.statuses;
  if (duel.ahead === null) return firstStatus === secondStatus ? `both ${firstStatus === "did not start" ? "didn't start" : firstStatus === "disqualified" ? "disqualified" : "retired"}` : "neither finished";
  const other = duel.ahead === drivers[0].number ? 1 : 0;
  const otherStatus = duel.statuses[other];
  if (otherStatus === "finished") return codeOf(drivers, duel.ahead);
  const why = otherStatus === "did not start" ? "didn't start" : otherStatus;
  return `${codeOf(drivers, duel.ahead)} (${drivers[other].code} ${why})`;
}
