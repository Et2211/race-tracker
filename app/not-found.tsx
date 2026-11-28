import Link from "next/link";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { PageLayout } from "@/components/templates/page-layout";

export default function NotFound() {
  return (
    <PageLayout masthead={<PageMasthead title="Page not found" sub="There is nothing at this address." />}>
      <section className="panel">
        <Link href="/" className="tab" style={{ alignSelf: "flex-start" }}>← All sessions</Link>
      </section>
    </PageLayout>
  );
}
