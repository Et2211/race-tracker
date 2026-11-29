import { SessionDashboard } from "@/components/organisms/session/session-dashboard";
import { sessionCircuit } from "@/lib/session/session-circuit";

/**
 * The page's part that depends on the address: the session, `?t=`, and its circuit. Kept apart from
 * the page so it waits inside the page's Suspense boundary (with partial prefetching, reading
 * params outside one ties the shell to one URL and slows navigation). Keyed by session, so
 * another session starts fresh.
 */
export async function SessionFromParams({ params, searchParams }: PageProps<"/session/[key]">) {
  const { key } = await params;
  const { t: timeParam } = await searchParams;
  const sessionKey = Number(key);
  const at = typeof timeParam === "string" && !Number.isNaN(Date.parse(timeParam)) ? Date.parse(timeParam) : null;
  return <SessionDashboard key={key} sessionKey={sessionKey} initialTime={at} circuitKey={await sessionCircuit(sessionKey)} />;
}
