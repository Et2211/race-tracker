import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LoadError } from "@/components/molecules/load-error";
import { SeasonTabs } from "@/components/molecules/season-tabs";
import { SeasonView } from "@/components/organisms/season/season-view";
import { SeasonViewTabs } from "@/components/organisms/season/season-view-tabs";
import { getSeasonData, seasonYears } from "@/lib/season/data";
import { seasonHref, seasonView } from "@/lib/season/views";

const yearOf = (value: string) => {
  const year = Number(value);
  return seasonYears().includes(year) ? year : null;
};

/** A season's analyses: the year tabs, the view tabs, and the chosen analysis (`?view=`). */
export async function SeasonAnalysis({ params, searchParams }: PageProps<"/season/[year]">) {
  await connection();
  const year = yearOf((await params).year);
  if (!year) notFound();
  const view = seasonView((await searchParams).view);
  let data;
  try {
    data = await getSeasonData(year);
  } catch (error) {
    return <LoadError title={`Could not load the ${year} season`} error={error} />;
  }
  return (
    <>
      <SeasonTabs years={seasonYears()} current={year} href={(season) => seasonHref(season, view)} />
      <SeasonViewTabs year={year} current={view} />
      <SeasonView view={view} data={data} year={year} />
    </>
  );
}
