import { Suspense } from "react";
import { PageLoading } from "@/components/templates/page-loading";
import { LiveFromParams } from "./live-from-params";

/** A session while it runs, from OpenF1's real-time feed. The address is read inside the boundary, so the page's shell is the same for every session and shows at once. */
export default function Page(props: PageProps<"/live/[key]">) {
  return (
    <Suspense fallback={<PageLoading label="Connecting…" />}>
      <LiveFromParams {...props} />
    </Suspense>
  );
}
