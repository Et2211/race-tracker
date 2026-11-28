import type { LiveStatusView } from "@/lib/live/http";
import type { useSession } from "./use-session";

/** What a session loader hook gives the dashboard: a replay's, or a live session's with the feed's status. */
export type SessionLoader = ReturnType<typeof useSession> & { live?: { status: LiveStatusView | null } };
