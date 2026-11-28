import { passingAid, type Battle, type TyreState } from "@/lib/timing/battles";

/** How close the pair is and how fast the gap is closing. */
export function battleDetail(b: Battle, year: number): string {
  const gap = `${b.gap.toFixed(1)} s`;
  if (b.kind === "fight") return `${gap} apart, within ${passingAid(year)} range`;
  if (b.kind === "catching") return `${gap} back, closing ${(-b.rate!).toFixed(1)} s a lap: within a second in about ${b.lapsToFight} lap${b.lapsToFight === 1 ? "" : "s"}`;
  return `${gap} apart${b.rate !== null && b.rate < -0.05 ? `, closing ${(-b.rate).toFixed(1)} s a lap` : ""}`;
}

const COMPOUND: Record<string, string> = { SOFT: "softs", MEDIUM: "mediums", HARD: "hards", INTERMEDIATE: "inters", WET: "wets" };

/** "mediums, 12 laps old". */
export function tyreText(s: TyreState | null): string {
  if (!s) return "tyres not known";
  const compound = s.compound ? (COMPOUND[s.compound] ?? s.compound.toLowerCase()) : "unknown tyres";
  return s.age === null ? compound : `${compound}, ${s.age} lap${s.age === 1 ? "" : "s"} old`;
}

/** Why a pair on different strategies is not a straight fight; null when it is one. */
export function strategyNote(b: Battle, name: (n: number) => string): string | null {
  const s = b.strategy;
  if (!s) return null;
  const parts: string[] = [];
  if (s.fresher && s.ageGap) parts.push(`${name(s.fresher === "behind" ? b.behind : b.ahead)} is on tyres ${Math.abs(s.ageGap)} laps fresher`);
  if (s.stopsAhead === 0 && s.stopsBehind > 0) parts.push(`${name(b.ahead)} has not stopped yet`);
  if (s.stopsBehind === 0 && s.stopsAhead > 0) parts.push(`${name(b.behind)} has not stopped yet`);
  return `Not a straight fight: ${parts.join("; ")}.`;
}
