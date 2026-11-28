import Link from "next/link";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { PageLayout } from "@/components/templates/page-layout";
import { panelClass } from "@/components/atoms/panel";
import { buttonClass } from "@/components/atoms/button";

export default function NotFound() {
  return (
    <PageLayout masthead={<PageMasthead title="Page not found" sub="There is nothing at this address." />}>
      <section className={panelClass()}>
        <Link href="/" className={buttonClass("tab")} style={{ alignSelf: "flex-start" }}>← All sessions</Link>
      </section>
    </PageLayout>
  );
}
