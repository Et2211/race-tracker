import type { RaceDetail } from "@/lib/season/race-detail";
import type { RaceView } from "@/lib/season/race-views";
import { NotStoredNote } from "./not-stored-note";
import { RacePitsSection } from "./race-pits-section";
import { RacePlacesSection } from "./race-places-section";
import { RaceStewardsSection } from "./race-stewards-section";
import { RaceStrategyView } from "./race-strategy-view";
import { RaceUndercutsSection } from "./race-undercuts-section";
import { RaceWearSection } from "./race-wear-section";

/** One view of a race. */
export function RaceDetailView({ view, detail }: { view: RaceView; detail: RaceDetail }) {
  switch (view) {
    case "wear":
      return <RaceWearSection detail={detail} />;
    case "pits":
      return <RacePitsSection detail={detail} />;
    case "undercuts":
      return <RaceUndercutsSection detail={detail} />;
    case "places":
      return <RacePlacesSection detail={detail} />;
    case "stewards":
      return <RaceStewardsSection detail={detail} />;
    case "strategy":
      return detail.strategy ? <RaceStrategyView race={detail.strategy} year={detail.year} /> : <NotStoredNote what="The tyre strategy" />;
  }
}
