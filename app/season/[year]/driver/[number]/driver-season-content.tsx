import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LoadError } from "@/components/molecules/load-error";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { DriverSeasonView } from "@/components/organisms/season/driver-season-view";
import { PageLayout } from "@/components/templates/page-layout";
import { getSeasonData, seasonYearOf } from "@/lib/season/data";

/** A driver's season page: their figures, teammate duels and every weekend. Not found for a driver who didn't take part. */
export async function DriverSeasonContent({ params }: PageProps<"/season/[year]/driver/[number]">) {
  await connection();
  const { year: yearText, number: numberText } = await params;
  const year = seasonYearOf(yearText);
  if (!year || !/^\d{1,3}$/.test(numberText)) notFound();
  let data;
  try {
    data = await getSeasonData(year);
  } catch (error) {
    return (
      <PageLayout masthead={<PageMasthead back={{ href: `/season/${year}`, label: `${year} season analysis` }} title="Driver" />} footer={<SiteFooter />}>
        <LoadError title={`Could not load the ${year} season`} error={error} />
      </PageLayout>
    );
  }
  const driver = data.drivers.find((entry) => entry.number === Number(numberText));
  if (!driver) notFound();
  return (
    <PageLayout
      masthead={<PageMasthead back={{ href: `/season/${year}`, label: `${year} season analysis` }} title={driver.name} sub={`#${driver.number} · ${driver.team} · ${year} season`} />}
      footer={<SiteFooter />}
    >
      <DriverSeasonView data={data} driver={driver} year={year} />
    </PageLayout>
  );
}
