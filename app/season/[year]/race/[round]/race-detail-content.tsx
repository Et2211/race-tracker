import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { buttonClass } from "@/components/atoms/button";
import { LoadError } from "@/components/molecules/load-error";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { RaceDetailView } from "@/components/organisms/season/race-detail-view";
import { RaceViewTabs } from "@/components/organisms/season/race-view-tabs";
import { PageLayout } from "@/components/templates/page-layout";
import { getRaceDetail, seasonYearOf } from "@/lib/season/data";
import { raceView } from "@/lib/season/race-views";
import { seasonHref } from "@/lib/season/views";

/** A race in detail, one view at a time (`?view=`). Not found for a round without a stored race. */
export async function RaceDetailContent({ params, searchParams }: PageProps<"/season/[year]/race/[round]">) {
  await connection();
  const { year: yearText, round: roundText } = await params;
  const year = seasonYearOf(yearText);
  if (!year || !/^\d{1,2}$/.test(roundText)) notFound();
  const view = raceView((await searchParams).view);
  const back = { href: seasonHref(year, "tyres"), label: `${year} season` };
  let detail;
  try {
    detail = await getRaceDetail(year, Number(roundText));
  } catch (error) {
    return (
      <PageLayout masthead={<PageMasthead back={back} title="Race" />} footer={<SiteFooter />}>
        <LoadError title={`Could not load the ${year} race`} error={error} />
      </PageLayout>
    );
  }
  if (!detail) notFound();
  return (
    <PageLayout
      masthead={
        <PageMasthead
          back={back}
          title={`${detail.label} · round ${detail.round}`}
          sub={`${year} season · the race in detail`}
          aside={<Link className={buttonClass("cta")} href={`/session/${detail.sessionKey}`}>Watch the replay →</Link>}
        />
      }
      footer={<SiteFooter />}
    >
      <RaceViewTabs year={year} round={detail.round} current={view} />
      <RaceDetailView view={view} detail={detail} />
    </PageLayout>
  );
}
