import { passingAid, type Battle, type TyreState } from "@/lib/timing/battles";

/** How close the pair is and how fast the gap is closing. */
export function battleDetail(battle: Battle, year: number): string {
  const gap = `${battle.gap.toFixed(1)} s`;
  if (battle.kind === "fight") return `${gap} apart, within ${passingAid(year)} range`;
  if (battle.kind === "catching") return `${gap} back, closing ${(-battle.rate!).toFixed(1)} s a lap: within a second in about ${battle.lapsToFight} lap${battle.lapsToFight === 1 ? "" : "s"}`;
  return `${gap} apart${battle.rate !== null && battle.rate < -0.05 ? `, closing ${(-battle.rate).toFixed(1)} s a lap` : ""}`;
}

const COMPOUND: Record<string, string> = { SOFT: "softs", MEDIUM: "mediums", HARD: "hards", INTERMEDIATE: "inters", WET: "wets" };

/** "mediums, 12 laps old". */
export function tyreText(tyres: TyreState | null): string {
  if (!tyres) return "tyres not known";
  const compound = tyres.compound ? (COMPOUND[tyres.compound] ?? tyres.compound.toLowerCase()) : "unknown tyres";
  return tyres.age === null ? compound : `${compound}, ${tyres.age} lap${tyres.age === 1 ? "" : "s"} old`;
}

/** Why a pair on different strategies is not a straight fight; null when it is one. */
export function strategyNote(battle: Battle, name: (n: number) => string): string | null {
  const strategy = battle.strategy;
  if (!strategy) return null;
  const parts: string[] = [];
  if (strategy.fresher && strategy.ageGap) parts.push(`${name(strategy.fresher === "behind" ? battle.behind : battle.ahead)} is on tyres ${Math.abs(strategy.ageGap)} laps fresher`);
  if (strategy.stopsAhead === 0 && strategy.stopsBehind > 0) parts.push(`${name(battle.ahead)} has not stopped yet`);
  if (strategy.stopsBehind === 0 && strategy.stopsAhead > 0) parts.push(`${name(battle.behind)} has not stopped yet`);
  return `Not a straight fight: ${parts.join("; ")}.`;
}
