import { Suspense } from "react";
import { PageLayout } from "@/components/templates/page-layout";
import { SessionFromParams } from "./session-from-params";

export default function Page(props: PageProps<"/session/[key]">) {
  return (
    <Suspense fallback={<PageLayout><p className="note">Loading…</p></PageLayout>}>
      <SessionFromParams {...props} />
    </Suspense>
  );
}
