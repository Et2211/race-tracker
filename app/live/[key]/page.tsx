import { Suspense } from "react";
import { PageLayout } from "@/components/templates/page-layout";
import { LiveFromParams } from "./live-from-params";

/** A session while it runs, from OpenF1's real-time feed. */
export default function Page(props: PageProps<"/live/[key]">) {
  return (
    <Suspense fallback={<PageLayout><p className="note">Connecting…</p></PageLayout>}>
      <LiveFromParams {...props} />
    </Suspense>
  );
}
