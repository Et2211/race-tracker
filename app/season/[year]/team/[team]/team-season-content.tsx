import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LoadError } from "@/components/molecules/load-error";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { TeamSeasonView } from "@/components/organisms/season/team-season-view";
import { PageLayout } from "@/components/templates/page-layout";
import { getSeasonData, seasonYearOf } from "@/lib/season/data";
import { teamSlug } from "@/lib/season/links";

/** A team's season page, found by the slug of its name. Not found for a team that didn't take part. */
export async function TeamSeasonContent({ params }: PageProps<"/season/[year]/team/[team]">) {
  await connection();
  const { year: yearText, team: slug } = await params;
  const year = seasonYearOf(yearText);
  if (!year) notFound();
  let data;
  try {
    data = await getSeasonData(year);
  } catch (error) {
    return (
      <PageLayout masthead={<PageMasthead back={{ href: `/season/${year}`, label: `${year} season analysis` }} title="Team" />} footer={<SiteFooter />}>
        <LoadError title={`Could not load the ${year} season`} error={error} />
      </PageLayout>
    );
  }
  const team = [...new Set(data.drivers.flatMap((driver) => driver.teams))].find((name) => teamSlug(name) === slug);
  if (!team) notFound();
  return (
    <PageLayout masthead={<PageMasthead back={{ href: `/season/${year}`, label: `${year} season analysis` }} title={team} sub={`${year} season`} />} footer={<SiteFooter />}>
      <TeamSeasonView data={data} team={team} year={year} />
    </PageLayout>
  );
}
