import { SEASON_VIEWS, seasonHref, type SeasonView } from "@/lib/season/views";
import { ViewTabs } from "@/components/molecules/view-tabs";

/** A tab per season analysis. */
export function SeasonViewTabs({ year, current }: { year: number; current: SeasonView }) {
  return <ViewTabs label="Season analysis" views={SEASON_VIEWS} current={current} href={(view) => seasonHref(year, view)} />;
}
