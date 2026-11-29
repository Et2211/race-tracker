import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { panelClass } from "@/components/atoms/panel";
import { RaceDetailContent } from "./race-detail-content";

export async function generateMetadata({ params }: PageProps<"/season/[year]/race/[round]">): Promise<Metadata> {
  const { year } = await params;
  return { title: /^\d{4}$/.test(year) ? `Race · ${year} season · Speed Trace` : "Speed Trace" };
}

export default function Page(props: PageProps<"/season/[year]/race/[round]">) {
  return (
    <Suspense
      fallback={
        <PageLayout masthead={<PageMasthead back title="Race" />} footer={<SiteFooter />}>
          <section className={panelClass()} aria-busy="true"><p className="note">Loading the season…</p></section>
        </PageLayout>
      }
    >
      <RaceDetailContent {...props} />
    </Suspense>
  );
}
