import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { panelClass } from "@/components/atoms/panel";
import { DriverSeasonContent } from "./driver-season-content";

export async function generateMetadata({ params }: PageProps<"/season/[year]/driver/[number]">): Promise<Metadata> {
  const { year } = await params;
  return { title: /^\d{4}$/.test(year) ? `Driver · ${year} season · Speed Trace` : "Speed Trace" };
}

export default function Page(props: PageProps<"/season/[year]/driver/[number]">) {
  return (
    <Suspense
      fallback={
        <PageLayout masthead={<PageMasthead back title="Driver" />} footer={<SiteFooter />}>
          <section className={panelClass()} aria-busy="true"><p className="note">Loading the season…</p></section>
        </PageLayout>
      }
    >
      <DriverSeasonContent {...props} />
    </Suspense>
  );
}
