"use client";
import { typicalGap, type TeamPace } from "@/lib/season/car-pace";

/** "typically 0.26% back · fastest 8×" (two text pieces, as it has always rendered). */
export function PaceLine({ team }: { team: TeamPace }) {
  return <>{typicalGap(team)}{team.fastest ? ` · fastest ${team.fastest}×` : ""}</>;
}
