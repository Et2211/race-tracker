import { LiveDashboard } from "@/components/organisms/session/live-dashboard";
import { sessionCircuit } from "@/lib/session/session-circuit";

/**
 * The page's part that depends on the address: the session and its circuit. Kept apart from the
 * page so it waits inside the page's Suspense boundary (with partial prefetching, reading params
 * outside one ties the shell to one URL and slows navigation). Keyed by session, so another
 * session starts fresh.
 */
export async function LiveFromParams({ params }: PageProps<"/live/[key]">) {
  const { key } = await params;
  const sessionKey = Number(key);
  return <LiveDashboard key={key} sessionKey={sessionKey} circuitKey={await sessionCircuit(sessionKey)} />;
}
