import type { SeasonData } from "@/lib/season/data";
import type { SeasonView as View } from "@/lib/season/views";
import { CarPaceSection } from "./car-pace-section";
import { DriverPaceSection } from "./driver-pace-section";
import { PitStopsSection } from "./pit-stops-section";
import { TyresSection } from "./tyres-section";
import { TyreWearSection } from "./tyre-wear-section";
import { UndercutsSection } from "./undercuts-section";
import { QualifyingRaceSection } from "./qualifying-race-section";
import { RacecraftSection } from "./racecraft-section";
import { StewardsSection } from "./stewards-section";
import { TeammatesSection } from "./teammates-section";

/** The analysis the view tabs point at. */
export function SeasonView({ view, data, year }: { view: View; data: SeasonData; year: number }) {
  switch (view) {
    case "teammates":
      return <TeammatesSection data={data} year={year} />;
    case "racecraft":
      return <RacecraftSection data={data} year={year} />;
    case "qualifying":
      return <QualifyingRaceSection data={data} year={year} />;
    case "tyres":
      return <TyresSection data={data} year={year} />;
    case "wear":
      return <TyreWearSection data={data} year={year} />;
    case "undercuts":
      return <UndercutsSection data={data} year={year} />;
    case "pits":
      return <PitStopsSection data={data} year={year} />;
    case "stewards":
      return <StewardsSection data={data} year={year} />;
    default:
      return (
        <>
          <CarPaceSection data={data} year={year} />
          <DriverPaceSection data={data} year={year} />
        </>
      );
  }
}
