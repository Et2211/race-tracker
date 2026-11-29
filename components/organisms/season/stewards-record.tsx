import type { Stewards } from "@/lib/season/stewards";
import { InsetCard } from "@/components/molecules/inset-card";
import { PenaltyList } from "./penalty-list";
import { StewardsDriverTable } from "./stewards-driver-table";
import { StewardsTeamTable } from "./stewards-team-table";
import styles from "./stewards-record.module.css";

/** The season's stewards' record: by driver, by team, and every decision. */
export function StewardsRecord({ stewards, year }: { stewards: Stewards; year: number }) {
  if (!stewards.drivers.length) return <p className="note">The stewards&apos; record starts once a qualifying or race of {year} is stored.</p>;
  return (
    <>
      <StewardsDriverTable drivers={stewards.drivers} year={year} />
      <div className={styles.columns}>
        <InsetCard title="By team">
          <StewardsTeamTable teams={stewards.teams} year={year} />
        </InsetCard>
        <InsetCard title="Every penalty">
          <PenaltyList penalties={stewards.penalties} year={year} />
        </InsetCard>
      </div>
    </>
  );
}
