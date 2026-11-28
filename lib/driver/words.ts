import type { LapOption } from "./lap-compare";
import type { PaceLap } from "./pace";
import { formatLapTime } from "@/lib/timing/format";

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th … 21st. */
export const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

/** "1 lap", "2 laps". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** A stint's trend in s/lap: + slower, − quicker, "–" when there is none. */
export function trendText(trend: number | null): string {
  if (trend === null) return "–";
  if (Math.abs(trend) < 0.005) return "0.00 s/lap";
  return `${trend > 0 ? "+" : "−"}${Math.abs(trend).toFixed(2)} s/lap`;
}

/** A lap-time axis label: m:ss, with a tenth only on half-second ticks. */
export const lapTimeTick = (v: number) => `${Math.floor(v / 60)}:${(v % 60).toFixed(v % 1 ? 1 : 0).padStart(v % 1 ? 4 : 2, "0")}`;

/** Seconds with a sign: "+0.12 s", "−0.30 s". */
export const signedSeconds = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)} s`;

/** How far before a corner the brake went on. */
export const brakeDistance = (v: number | null) => (v === null ? "–" : v < 5 ? "at the turn" : `${Math.round(v)} m`);

/** A speed, or "–". */
export const speedText = (v: number | null) => (v === null ? "–" : `${v}`);

const NOTE: Record<NonNullable<LapOption["note"]>, string> = { first: "lap 1", out: "out-lap", in: "in-lap" };

/** A lap in a picker: "L12 · 1:31.824 · deleted · out-lap". */
export const lapOptionLabel = (o: LapOption) => `L${o.lap} · ${formatLapTime(o.time)}${o.deleted ? " · deleted" : ""}${o.note ? ` · ${NOTE[o.note]}` : ""}`;

/** A minus b with its sign (+ when a is larger), or "–" when either is missing. */
export const difference = (a: number | null, b: number | null, format: (n: number) => string) =>
  a === null || b === null ? "–" : `${a - b > 0 ? "+" : a - b < 0 ? "−" : ""}${format(Math.abs(a - b))}`;

/** Why a lap doesn't show pace, in words ("" for a clean lap). */
export const PACE_STATUS: Record<PaceLap["status"], string> = { clean: "", first: "standing start", in: "pit in-lap", out: "pit out-lap", neutralised: "safety car, VSC or red flag", slow: "over 7% off their best" };
