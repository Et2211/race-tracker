import { Suspense } from "react";
import { PageLoading } from "@/components/templates/page-loading";
import { SessionFromParams } from "./session-from-params";

/** A recorded session's replay. The address is read inside the boundary, so the page's shell is the same for every session and shows at once. */
export default function Page(props: PageProps<"/session/[key]">) {
  return (
    <Suspense fallback={<PageLoading label="Loading…" />}>
      <SessionFromParams {...props} />
    </Suspense>
  );
}
