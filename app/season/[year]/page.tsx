import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CarPace } from "@/components/organisms/season/car-pace";
import { LoadError } from "@/components/molecules/load-error";
import { SeasonTabs } from "@/components/molecules/season-tabs";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { getSeasonData, seasonYears } from "@/lib/season/data";
import { FIRST_YEAR } from "@/lib/session/catalog";
import { panelClass } from "@/components/atoms/panel";

const yearOf = (value: string) => {
  const year = Number(value);
  return seasonYears().includes(year) ? year : null;
};

export async function generateMetadata({ params }: PageProps<"/season/[year]">): Promise<Metadata> {
  // No clock here (the page itself checks the year against the current one): just the shape.
  const { year } = await params;
  return { title: /^\d{4}$/.test(year) && Number(year) >= FIRST_YEAR ? `${year} season · Speed Trace` : "Speed Trace" };
}

async function Season({ params }: PageProps<"/season/[year]">) {
  await connection();
  const year = yearOf((await params).year);
  if (!year) notFound();
  let data;
  try {
    data = await getSeasonData(year);
  } catch (error) {
    return <LoadError title={`Could not load the ${year} season`} error={error} />;
  }
  return (
    <>
      <SeasonTabs years={seasonYears()} current={year} href={(season) => `/season/${season}`} />
      <section className={panelClass()} aria-labelledby="pace-title">
        <div className="split">
          <h2 id="pace-title">Car pace</h2>
          <span className="muted">From every qualifying of {year} so far</span>
        </div>
        <p className="note">
          How far each team&apos;s fastest car was behind the fastest car in qualifying, round by round. Zero is the fastest car; lower down is slower. Times are the official
          classification&apos;s best of Q1, Q2 and Q3.
        </p>
        <CarPace pace={data.pace} year={year} />
        <p className="note">
          Limits: a team knocked out in Q1 or Q2 set its time on a slower track than the Q3 runners, and rain or a red flag can leave some teams several percent back (those
          rounds are marked ▼ where they leave the scale). The typical gap is the median, so one such round doesn&apos;t move it. A car disqualified or left out of the
          classification counts as no time. Sprint qualifying is left out.
        </p>
      </section>
    </>
  );
}

export default function Page(props: PageProps<"/season/[year]">) {
  return (
    <PageLayout masthead={<PageMasthead back title="Season analysis" sub="How the cars and drivers compared over a whole season, from every session stored." />} footer={<SiteFooter />}>
      <Suspense fallback={<section className={panelClass()} aria-busy="true"><p className="note">Loading the season…</p></section>}>
        <Season {...props} />
      </Suspense>
    </PageLayout>
  );
}
