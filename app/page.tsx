import { connection } from "next/server";
import { Suspense } from "react";
import { SeasonCalendar } from "@/components/organisms/home/season-calendar";
import { LatestRace } from "@/components/organisms/home/latest-race";
import { NextSession } from "@/components/organisms/home/next-session";
import { PointsChart } from "@/components/organisms/home/points-chart";
import { Standings } from "@/components/organisms/home/standings";
import { SeasonHero } from "@/components/organisms/home/season-hero";
import { getHomeData } from "@/lib/home/data";
import { LoadError } from "@/components/molecules/load-error";
import { SeasonTabs } from "@/components/molecules/season-tabs";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { FIRST_YEAR } from "@/lib/session/catalog";
import { panelClass } from "@/components/atoms/panel";
import styles from "./page.module.css";

async function Season({ searchParams }: PageProps<"/">) {
  await connection();
  const latestYear = new Date().getUTCFullYear();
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
          <NextSession next={data.next} meetings={data.meetings} />
        ) : (
          <SeasonHero year={year} meetings={data.meetings} standings={data.standings} />
        )}
        {data.latest && <LatestRace latest={data.latest} />}
      </div>
      <SeasonCalendar data={data} />
      {data.standings ? (
        <>
          <Standings standings={data.standings} />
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

export default function Home(props: PageProps<"/">) {
  return (
    <PageLayout
      masthead={<PageMasthead home={false} title="Formula 1, live and replayed" sub="Follow every session on a live track map with timing, gaps and flags, or replay any session since 2023." />}
      footer={<SiteFooter />}
    >
      <Suspense fallback={<section className={panelClass()} aria-busy="true"><p className="note">Loading the season…</p></section>}>
        <Season {...props} />
      </Suspense>
    </PageLayout>
  );
}
