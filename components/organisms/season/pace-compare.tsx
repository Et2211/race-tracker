"use client";

import type { PaceRound } from "@/lib/season/car-pace";
import type { PaceSeries } from "@/lib/season/pace-series";
import { paceScale } from "@/lib/season/round-scale";
import { RoundCompare } from "./round-compare";

/** Teams (or drivers) compared on the pace scale, starting with the fastest `initial` (as `lines` come ranked). A client component: the scale holds functions, which a server component can't pass. */
export function PaceCompare({ lines, rounds, ceiling, noun, initial = 3 }: { lines: PaceSeries[]; rounds: PaceRound[]; ceiling: number; /** "teams", "drivers". */ noun: string; initial?: number }) {
  return <RoundCompare lines={lines} rounds={rounds} scale={paceScale(ceiling)} noun={noun} initial={lines.slice(0, initial).map((line) => line.id)} label={`Compare ${noun}`} />;
}
