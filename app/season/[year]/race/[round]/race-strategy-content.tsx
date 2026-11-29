import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LoadError } from "@/components/molecules/load-error";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { RaceStrategyView } from "@/components/organisms/season/race-strategy-view";
import { PageLayout } from "@/components/templates/page-layout";
import { getSeasonData, seasonYearOf } from "@/lib/season/data";
import { seasonHref } from "@/lib/season/views";

/** A race's strategy page. Not found for a round without a stored race. */
export async function RaceStrategyContent({ params }: PageProps<"/season/[year]/race/[round]">) {
  await connection();
  const { year: yearText, round: roundText } = await params;
  const year = seasonYearOf(yearText);
  if (!year || !/^\d{1,2}$/.test(roundText)) notFound();
  const back = { href: seasonHref(year, "tyres"), label: `${year} tyres` };
  let data;
  try {
    data = await getSeasonData(year);
  } catch (error) {
    return (
      <PageLayout masthead={<PageMasthead back={back} title="Race strategy" />} footer={<SiteFooter />}>
        <LoadError title={`Could not load the ${year} season`} error={error} />
      </PageLayout>
    );
  }
  const race = data.strategy.rounds.find((entry) => entry.round === Number(roundText));
  if (!race) notFound();
  return (
    <PageLayout masthead={<PageMasthead back={back} title={`${race.label} · round ${race.round}`} sub={`${year} season · race strategy`} />} footer={<SiteFooter />}>
      <RaceStrategyView race={race} year={year} />
    </PageLayout>
  );
}
