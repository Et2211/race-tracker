import { Suspense } from "react";
import { PageLayout } from "@/components/templates/page-layout";
import { LiveDashboard } from "@/components/organisms/session/live-dashboard";

async function LiveFromParams({ params }: PageProps<"/live/[key]">) {
  const { key } = await params;
  return <LiveDashboard key={key} sessionKey={Number(key)} />;
}

/** A session while it runs, from OpenF1's real-time feed. */
export default function Page(props: PageProps<"/live/[key]">) {
  return (
    <Suspense fallback={<PageLayout><p className="note">Connecting…</p></PageLayout>}>
      <LiveFromParams {...props} />
    </Suspense>
  );
}
