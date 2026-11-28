import { SessionDashboard } from "@/components/organisms/session/session-dashboard";

export async function SessionFromParams({ params, searchParams }: PageProps<"/session/[key]">) {
  const { key } = await params;
  const { t: timeParam } = await searchParams;
  const at = typeof timeParam === "string" && !Number.isNaN(Date.parse(timeParam)) ? Date.parse(timeParam) : null;
  return <SessionDashboard key={key} sessionKey={Number(key)} initialTime={at} />;
}
