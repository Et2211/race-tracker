import type { SeasonData } from "@/lib/season/data";
import type { DriverSeason } from "@/lib/season/driver-season";
import { teamHref } from "@/lib/season/links";
import { netTrack } from "@/lib/season/racecraft";
import { signedCount } from "@/lib/season/racecraft-words";
import { averagePlace } from "@/lib/season/qualifying-race-words";
import { seasonHref } from "@/lib/season/views";
import { StatTile } from "@/components/molecules/stat-tile";
import { StatTiles } from "@/components/molecules/stat-tiles";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { driverSeries } from "@/lib/season/pace-series";
import { PenaltyList } from "./penalty-list";
import { LARGE, PaceChart } from "./pace-chart";
import { DriverRoundsTable } from "./driver-rounds-table";
import { TeammateHeadToHead } from "./teammate-head-to-head";
import Link from "next/link";

/** One driver's season: the headline figures, their qualifying pace, their teammate duels, and every weekend. */
export function DriverSeasonView({ data, driver, year }: { data: SeasonData; driver: DriverSeason; year: number }) {
  const qualifyingRace = data.qualifyingRace.drivers.find((entry) => entry.number === driver.number);
  const racecraft = data.racecraft.drivers.find((entry) => entry.number === driver.number);
  const stewards = data.stewards.drivers.find((entry) => entry.number === driver.number);
  const pairings = data.headToHead.pairings.filter((pairing) => pairing.drivers.some((entry) => entry.number === driver.number));
  const penalties = data.stewards.penalties.filter((penalty) => penalty.code === driver.code);
  const paceLines = driverSeries(data.driverPace.drivers, new Map(data.drivers.map((entry) => [entry.number, entry.name])));
  const ownPace = paceLines.find((line) => line.id === String(driver.number));
  // Their teammate: the other driver of their latest team with the most qualifying times.
  const teammate = data.driverPace.drivers.filter((entry) => entry.team === driver.team && entry.number !== driver.number).sort((first, second) => second.rounds - first.rounds)[0];
  const teammatePace = teammate ? paceLines.find((line) => line.id === String(teammate.number)) : undefined;
  return (
    <>
      <AnalysisSection
        id="driver-summary-title"
        title={<>Season so far</>}
        source={
          <>
            {driver.teams.map((team, index) => (
              <span key={team}>
                {index > 0 && ", "}
                <Link href={teamHref(year, team)} className="inline-link">{team}</Link>
              </span>
            ))}
          </>
        }
      >
        <StatTiles>
          <StatTile label="Races" value={String(racecraft?.races ?? 0)} sub={`${qualifyingRace?.retirements ?? 0} not finished`} />
          <StatTile label="Qualifying" value={averagePlace(qualifyingRace?.qualifying.average ?? null)} sub="Average position" />
          <StatTile label="Finish" value={averagePlace(qualifyingRace?.finish.average ?? null)} sub="Average, races finished" />
          <StatTile label="Lap 1" value={signedCount(racecraft?.lapOne.gained ?? 0)} sub="Places gained in all" />
          <StatTile label="Passes on track" value={racecraft ? signedCount(netTrack(racecraft)) : "–"} sub={racecraft ? `${racecraft.made.track} made, ${racecraft.lost.track} lost` : undefined} />
          <StatTile label="Penalties" value={String(stewards?.penalties ?? 0)} sub={`${(stewards?.deletedLaps.qualifying ?? 0) + (stewards?.deletedLaps.race ?? 0)} laps deleted`} />
        </StatTiles>
      </AnalysisSection>
      {ownPace ? (
        <AnalysisSection id="driver-pace-title" title={<>Qualifying pace</>} source={<Link href={seasonHref(year, "pace")} className="inline-link">Every driver</Link>} intro={<>Their best lap in each qualifying, behind the fastest car{teammatePace ? <>; their teammate, {teammatePace.label}, dashed in the team colour</> : null}; every other driver in grey (point at one to name them).</>}>
          <PaceChart series={ownPace} others={paceLines.filter((line) => line !== ownPace)} companion={teammatePace} rounds={data.pace.rounds} ceiling={data.driverPace.ceiling} frame={LARGE} />
        </AnalysisSection>
      ) : null}
      <AnalysisSection id="driver-teammates-title" title={<>Against their teammate</>} source={<Link href={seasonHref(year, "teammates")} className="inline-link">Every team</Link>}>
        <TeammateHeadToHead headToHead={{ pairings }} year={year} />
      </AnalysisSection>
      <AnalysisSection id="driver-rounds-title" title={<>Round by round</>}>
        <DriverRoundsTable rounds={driver.rounds} code={driver.code} year={year} />
      </AnalysisSection>
      <AnalysisSection id="driver-penalties-title" title={<>Penalties</>} source={<Link href={seasonHref(year, "stewards")} className="inline-link">Stewards&apos; record</Link>}>
        <PenaltyList penalties={penalties} year={year} />
      </AnalysisSection>
    </>
  );
}
