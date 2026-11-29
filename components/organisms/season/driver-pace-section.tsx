import { MIN_RANKED_ROUNDS } from "@/lib/season/driver-pace";
import type { SeasonData } from "@/lib/season/data";
import { driverSeries } from "@/lib/season/pace-series";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { PaceCompare } from "./pace-compare";
import { PaceRanking } from "./pace-ranking";
import { PaceTable } from "./pace-table";

/** Driver pace: each driver's qualifying gap to the fastest car, round by round; ranked, compared, and as a table. */
export function DriverPaceSection({ data, year }: { data: SeasonData; year: number }) {
  const { drivers, ceiling } = data.driverPace;
  const names = new Map(data.drivers.map((driver) => [driver.number, driver.name]));
  const lines = driverSeries(drivers, names);
  const ranked = lines.filter((_, index) => drivers[index].rounds >= MIN_RANKED_ROUNDS);
  const unranked = drivers.filter((driver) => driver.rounds < MIN_RANKED_ROUNDS);
  if (data.pace.rounds.filter((round) => round.fastest !== null).length < 2) return null;
  return (
    <AnalysisSection
      id="driver-pace-title"
      title={<>Driver pace</>}
      source={<>From every qualifying of {year} so far</>}
      intro={
        <>
          The same measure per driver: how far each driver&apos;s best lap was behind the fastest car, round by round. Between teammates it shows the driver; across teams it is
          mostly the car. On the chart a team&apos;s slower driver (over the season) is dashed.
        </>
      }
      limits={
        <>
          The same limits as car pace: a driver out in Q1 or Q2 set their time on a slower track, and rain or a red flag can leave some several percent back. A driver ranks
          once they have {MIN_RANKED_ROUNDS} qualifying times, so a substitute&apos;s one session doesn&apos;t top the list.
        </>
      }
    >
      {ranked.length ? <PaceRanking lines={ranked} label="Typical gap to the fastest car, fastest driver first" /> : null}
      {unranked.length ? (
        <p className="note">
          Not ranked, fewer than {MIN_RANKED_ROUNDS} qualifying times: {unranked.map((driver) => `${names.get(driver.number) ?? driver.code} (${driver.rounds})`).join(", ")}.
        </p>
      ) : null}
      <PaceCompare lines={lines} rounds={data.pace.rounds} ceiling={ceiling} noun="drivers" initial={4} />
      <PaceTable lines={lines} rounds={data.pace.rounds} heading="Driver" summary="Driver pace by round, as a table" label="Driver pace by round" />
    </AnalysisSection>
  );
}
