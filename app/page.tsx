import { connection } from "next/server";
import { Suspense } from "react";
import { SeasonCalendar } from "@/components/home/calendar";
import { LatestRace } from "@/components/home/latest-race";
import { NextSession } from "@/components/home/next-session";
import { PointsChart } from "@/components/home/points-chart";
import { Standings } from "@/components/home/standings";
import { getHomeData } from "@/lib/home/data";
import { LoadError } from "@/components/molecules/load-error";
import { SeasonTabs } from "@/components/molecules/season-tabs";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { FIRST_YEAR } from "@/lib/session/catalog";
import { panelClass } from "@/components/atoms/panel";

async function Season({ searchParams }: PageProps<"/">) {
  await connection();
  const latestYear = new Date().getUTCFullYear();
  const asked = Number((await searchParams).season);
  const year = Number.isInteger(asked) && asked >= FIRST_YEAR && asked <= latestYear ? asked : latestYear;
  const years = Array.from({ length: latestYear - FIRST_YEAR + 1 }, (_, i) => latestYear - i);

  let data;
  try {
    data = await getHomeData(year);
  } catch (e) {
    return <LoadError title={`Could not load the ${year} season`} error={e} />;
  }
  const champion = data.standings?.drivers[0] ?? null;

  return (
    <>
      <SeasonTabs years={years} current={year} href={(y) => (y === latestYear ? "/" : `/?season=${y}`)} end={{ href: `/season/${year}`, label: `${year} season analysis →` }} />
      <div className="row">
        {data.next ? (
          <NextSession next={data.next} meetings={data.meetings} />
        ) : (
          <section className={panelClass("hero")}>
            <div className="hero-copy">
              <div className="hd" style={{ color: "var(--red-text)" }}>{year} season</div>
              {champion ? (
                <>
                  <h2 className="hero-title">
                    {champion.fullName || champion.name || champion.code} <span className="hero-num">#{champion.driver}</span>
                  </h2>
                  <p className="hero-sub">{year} world champion · {champion.points} points{champion.team ? ` · ${champion.team}` : ""}</p>
                </>
              ) : (
                <h2 className="hero-title">Season complete</h2>
              )}
              <p className="muted" style={{ margin: 0 }}>{data.meetings.filter((m) => !m.cancelled).length} rounds{data.standings?.teams[0] ? ` · ${data.standings.teams[0].team} won the constructors' championship` : ""}</p>
            </div>
          </section>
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
