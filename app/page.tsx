import { Suspense } from "react";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { PageLayout } from "@/components/templates/page-layout";
import { panelClass } from "@/components/atoms/panel";
import { HomeSeason } from "./home-season";

export default function Home(props: PageProps<"/">) {
  return (
    <PageLayout
      masthead={<PageMasthead home={false} title="Formula 1, live and replayed" sub="Follow every session on a live track map with timing, gaps and flags, or replay any session since 2023." />}
      footer={<SiteFooter />}
    >
      <Suspense fallback={<section className={panelClass()} aria-busy="true"><p className="note">Loading the season…</p></section>}>
        <HomeSeason {...props} />
      </Suspense>
    </PageLayout>
  );
}
