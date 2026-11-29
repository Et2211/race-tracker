import { RACE_VIEWS, raceViewHref, type RaceView } from "@/lib/season/race-views";
import { ViewTabs } from "@/components/molecules/view-tabs";

/** A tab per view of one race. */
export function RaceViewTabs({ year, round, current }: { year: number; round: number; current: RaceView }) {
  return <ViewTabs label="Race analysis" views={RACE_VIEWS} current={current} href={(view) => raceViewHref(year, round, view)} />;
}
