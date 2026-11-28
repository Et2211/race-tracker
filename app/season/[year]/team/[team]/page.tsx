import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { panelClass } from "@/components/atoms/panel";
import { TeamSeasonContent } from "./team-season-content";

export async function generateMetadata({ params }: PageProps<"/season/[year]/team/[team]">): Promise<Metadata> {
  const { year } = await params;
  return { title: /^\d{4}$/.test(year) ? `Team · ${year} season · Speed Trace` : "Speed Trace" };
}

export default function Page(props: PageProps<"/season/[year]/team/[team]">) {
  return (
    <Suspense
      fallback={
        <PageLayout masthead={<PageMasthead back title="Team" />} footer={<SiteFooter />}>
          <section className={panelClass()} aria-busy="true"><p className="note">Loading the season…</p></section>
        </PageLayout>
      }
    >
      <TeamSeasonContent {...props} />
    </Suspense>
  );
}
