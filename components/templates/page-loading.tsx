import { BackLink } from "@/components/atoms/back-link";
import { LoadingPanel } from "@/components/molecules/loading-panel";
import { PageLayout } from "./page-layout";

/**
 * A session page before it knows which session it is: laid out as the dashboard's own loading
 * panel, which follows, and drawing no circuit until that panel can draw the right one.
 */
export function PageLoading({ label }: { label: string }) {
  return (
    <PageLayout>
      <BackLink />
      <LoadingPanel label={label} random={false} />
    </PageLayout>
  );
}
