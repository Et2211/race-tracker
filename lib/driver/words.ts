import type { LapOption } from "./lap-compare";
import type { PaceLap } from "./pace";
import { formatLapTime } from "@/lib/timing/format";

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th … 21st. */
export const ordinal = (place: number) => `${place}${place % 100 >= 11 && place % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][place % 10] ?? "th"}`;

/** "1 lap", "2 laps". */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** A stint's trend in s/lap: + slower, − quicker, "–" when there is none. */
export function trendText(trend: number | null): string {
  if (trend === null) return "–";
  if (Math.abs(trend) < 0.005) return "0.00 s/lap";
  return `${trend > 0 ? "+" : "−"}${Math.abs(trend).toFixed(2)} s/lap`;
}

/** A lap-time axis label: m:ss, with a tenth only on half-second ticks. */
export const lapTimeTick = (value: number) => `${Math.floor(value / 60)}:${(value % 60).toFixed(value % 1 ? 1 : 0).padStart(value % 1 ? 4 : 2, "0")}`;

/** Seconds with a sign: "+0.12 s", "−0.30 s". */
export const signedSeconds = (value: number) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)} s`;

/** How far before a corner the brake went on. */
export const brakeDistance = (value: number | null) => (value === null ? "–" : value < 5 ? "at the turn" : `${Math.round(value)} m`);

/** A speed, or "–". */
export const speedText = (value: number | null) => (value === null ? "–" : `${value}`);

const NOTE: Record<NonNullable<LapOption["note"]>, string> = { first: "lap 1", out: "out-lap", in: "in-lap" };

/** A lap in a picker: "L12 · 1:31.824 · deleted · out-lap". */
export const lapOptionLabel = (option: LapOption) => `L${option.lap} · ${formatLapTime(option.time)}${option.deleted ? " · deleted" : ""}${option.note ? ` · ${NOTE[option.note]}` : ""}`;

/** A minus b with its sign (+ when a is larger), or "–" when either is missing. */
export const difference = (value: number | null, other: number | null, format: (n: number) => string) =>
  value === null || other === null ? "–" : `${value - other > 0 ? "+" : value - other < 0 ? "−" : ""}${format(Math.abs(value - other))}`;

/** Why a lap doesn't show pace, in words ("" for a clean lap). */
export const PACE_STATUS: Record<PaceLap["status"], string> = { clean: "", first: "standing start", in: "pit in-lap", out: "pit out-lap", neutralised: "safety car, VSC or red flag", slow: "over 7% off their best" };
