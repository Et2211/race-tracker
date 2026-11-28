import { SessionDashboard } from "@/components/organisms/session/session-dashboard";

export async function SessionFromParams({ params, searchParams }: PageProps<"/session/[key]">) {
  const { key } = await params;
  const { t } = await searchParams;
  const at = typeof t === "string" && !Number.isNaN(Date.parse(t)) ? Date.parse(t) : null;
  return <SessionDashboard key={key} sessionKey={Number(key)} initialTime={at} />;
}
