import Link from "next/link";
import type { SeasonData } from "@/lib/season/data";
import { gapPct } from "@/lib/season/car-pace";
import { tenths } from "@/lib/season/pit-crews-words";
import { seasonHref } from "@/lib/season/views";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { StatTile } from "@/components/molecules/stat-tile";
import { StatTiles } from "@/components/molecules/stat-tiles";
import { TeamDriversList } from "./team-drivers-list";
import { TeammateHeadToHead } from "./teammate-head-to-head";

/** One team's season: its drivers, car pace, pit crew and stewards' record, and its teammate duels. */
export function TeamSeasonView({ data, team, year }: { data: SeasonData; team: string; year: number }) {
  const drivers = data.drivers.filter((driver) => driver.teams.includes(team));
  const pace = data.pace.teams.find((entry) => entry.team === team);
  const pits = data.pitCrews.teams.find((entry) => entry.team === team);
  const stewards = data.stewards.teams.find((entry) => entry.team === team);
  const pairings = data.headToHead.pairings.filter((pairing) => pairing.team === team);
  const colour = pace?.colour ?? drivers[0]?.colour ?? "var(--muted)";
  return (
    <>
      <AnalysisSection id="team-summary-title" title={<>Season so far</>}>
        <TeamDriversList drivers={drivers} colour={colour} year={year} />
        <StatTiles>
          <StatTile label="Car pace" value={pace?.median == null ? "–" : pace.median === 0 ? "Fastest" : gapPct(pace.median)} sub={pace ? `Typically, behind the fastest car in qualifying${pace.fastest ? ` · fastest ${pace.fastest}×` : ""}` : "No qualifying stored"} />
          <StatTile label="Pit stops" value={String(pits?.stops ?? 0)} sub={pits ? `Typically ${tenths(pits.stationary.median)} stationary` : undefined} />
          <StatTile label="Best stop" value={tenths(pits?.stationary.best?.seconds ?? null)} sub={pits?.stationary.best ? `${pits.stationary.best.code}, R${pits.stationary.best.round} ${pits.stationary.best.label}` : undefined} />
          <StatTile label="Penalties" value={String(stewards?.penalties ?? 0)} sub={`${stewards?.incidents ?? 0} incidents investigated`} />
          <StatTile label="Laps deleted" value={String((stewards?.deletedLaps.qualifying ?? 0) + (stewards?.deletedLaps.race ?? 0))} sub={`${stewards?.deletedLaps.qualifying ?? 0} in qualifying, ${stewards?.deletedLaps.race ?? 0} in races`} />
        </StatTiles>
      </AnalysisSection>
      <AnalysisSection id="team-teammates-title" title={<>Teammates</>} source={<Link href={seasonHref(year, "teammates")} className="inline-link">Every team</Link>}>
        <TeammateHeadToHead headToHead={{ pairings }} year={year} />
      </AnalysisSection>
    </>
  );
}
