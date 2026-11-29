import type { SeasonData } from "@/lib/season/data";
import { AnalysisSection } from "@/components/molecules/analysis-section";
import { driverOrder } from "@/lib/season/pace-series";
import { DriverMeasureCompare } from "./driver-measure-compare";
import { StewardsRecord } from "./stewards-record";

/** What race control said about each driver. */
export function StewardsSection({ data, year }: { data: SeasonData; year: number }) {
  return (
    <AnalysisSection
      id="stewards-title"
      title={<>Stewards&apos; record</>}
      source={<>From race control in every qualifying and race of {year} so far</>}
      intro={
        <>
          What race control said about each driver: incidents the stewards noted or investigated and how they ended, penalty decisions, black and white flags, and laps
          deleted (mostly for track limits). Each is counted once, though race control announces most of them several times.
        </>
      }
      limits={
        <>
          Limits: an incident counts once per car named, and as penalised only when a decision names that car at the same time stamp. Decisions published after a
          session (or after the data was stored) aren&apos;t in race control, so some incidents show no decision. Reprimands count as penalties. Practice and sprints
          are left out.
        </>
      }
    >
      <DriverMeasureCompare key="penalties" drivers={data.drivers} rounds={data.pace.rounds} measures={["penalties"]} {...driverOrder(data.driverPace.drivers)} label="Penalties through the season" note={<>Penalties in qualifying and races, added up round by round. A running total starts at a driver&apos;s first race and stops at their last, flat through any round they missed; it breaks at a round with nothing stored.</>} />
      <StewardsRecord stewards={data.stewards} year={year} />
    </AnalysisSection>
  );
}
