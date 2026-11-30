import { connection } from "next/server";
import { currentYear } from "@/lib/clock";
import { SeasonCalendar } from "@/components/organisms/home/season-calendar";
import { LatestRace } from "@/components/organisms/home/latest-race";
import { NextSession } from "@/components/organisms/home/next-session";
import { PointsChart } from "@/components/organisms/home/points-chart";
import { Standings } from "@/components/organisms/home/standings";
import { SeasonHero } from "@/components/organisms/home/season-hero";
import { getHomeData } from "@/lib/home/data";
import { withTesting } from "@/lib/home/next";
import { LoadError } from "@/components/molecules/load-error";
import { SeasonTabs } from "@/components/molecules/season-tabs";
import { FIRST_YEAR } from "@/lib/session/catalog";
import { panelClass } from "@/components/atoms/panel";
import styles from "./home-season.module.css";

export async function HomeSeason({ searchParams }: PageProps<"/">) {
  await connection();
  const latestYear = currentYear();
  const asked = Number((await searchParams).season);
  const year = Number.isInteger(asked) && asked >= FIRST_YEAR && asked <= latestYear ? asked : latestYear;
  const years = Array.from({ length: latestYear - FIRST_YEAR + 1 }, (_, index) => latestYear - index);

  let data;
  try {
    data = await getHomeData(year);
  } catch (error) {
    return <LoadError title={`Could not load the ${year} season`} error={error} />;
  }

  return (
    <>
      <SeasonTabs years={years} current={year} href={(season) => (season === latestYear ? "/" : `/?season=${season}`)} end={{ href: `/season/${year}`, label: `${year} season analysis →` }} />
      <div className={styles.row}>
        {data.next ? (
          <NextSession next={data.next} meetings={withTesting(data.meetings, data.testing)} />
        ) : (
          <SeasonHero year={year} meetings={data.meetings} standings={data.standings} final={data.standingsFinal} />
        )}
        {data.latest && <LatestRace latest={data.latest} year={year} />}
      </div>
      <SeasonCalendar data={data} />
      {data.standings ? (
        <>
          <Standings standings={data.standings} year={year} />
          {data.progression && <PointsChart progression={data.progression} year={year} />}
        </>
      ) : (
        <section className={panelClass()}>
          <h2>Championship</h2>
          <p className="note">No standings yet for this season.</p>
        </section>
      )}
    </>
  );
}
