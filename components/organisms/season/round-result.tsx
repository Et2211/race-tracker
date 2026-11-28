"use client";
import { gapPct, lapTime, type PacePoint } from "@/lib/season/car-pace";

/** What a team did in one round, in words. */
export function RoundResult({ point }: { point: PacePoint }) {
  if (point.round.fastest === null) return <>no qualifying stored</>;
  if (point.gap === null || point.time === null) return <>no time</>;
  const time = <span className="num">{lapTime(point.time)}</span>;
  if (point.gap === 0) return <>fastest car · {time}</>;
  return <><span className="num">{gapPct(point.gap)}</span> behind · {time}</>;
}
