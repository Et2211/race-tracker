import { Suspense } from "react";
import { PageLayout } from "@/components/templates/page-layout";
import { SessionDashboard } from "@/components/organisms/session/session-dashboard";

async function SessionFromParams({ params, searchParams }: PageProps<"/session/[key]">) {
  const { key } = await params;
  const { t } = await searchParams;
  const at = typeof t === "string" && !Number.isNaN(Date.parse(t)) ? Date.parse(t) : null;
  return <SessionDashboard key={key} sessionKey={Number(key)} initialTime={at} />;
}

export default function Page(props: PageProps<"/session/[key]">) {
  return (
    <Suspense fallback={<PageLayout><p className="note">Loading…</p></PageLayout>}>
      <SessionFromParams {...props} />
    </Suspense>
  );
}
