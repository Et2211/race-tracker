import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { FIRST_YEAR } from "@/lib/session/catalog";
import { panelClass } from "@/components/atoms/panel";
import { SeasonAnalysis } from "./season-analysis";

export async function generateMetadata({ params }: PageProps<"/season/[year]">): Promise<Metadata> {
  // No clock here (the page itself checks the year against the current one): just the shape.
  const { year } = await params;
  return { title: /^\d{4}$/.test(year) && Number(year) >= FIRST_YEAR ? `${year} season · Speed Trace` : "Speed Trace" };
}

export default function Page(props: PageProps<"/season/[year]">) {
  return (
    <PageLayout masthead={<PageMasthead back title="Season analysis" sub="How the cars and drivers compared over a whole season, from every session stored." />} footer={<SiteFooter />}>
      <Suspense fallback={<section className={panelClass()} aria-busy="true"><p className="note">Loading the season…</p></section>}>
        <SeasonAnalysis {...props} />
      </Suspense>
    </PageLayout>
  );
}
