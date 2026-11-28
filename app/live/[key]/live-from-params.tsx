import { LiveDashboard } from "@/components/organisms/session/live-dashboard";

export async function LiveFromParams({ params }: PageProps<"/live/[key]">) {
  const { key } = await params;
  return <LiveDashboard key={key} sessionKey={Number(key)} />;
}
