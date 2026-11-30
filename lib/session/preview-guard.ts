import { previewing } from "@/lib/clock";

/**
 * Scheduled jobs (downloads, calendar, live relays) write for real, so they are off while the
 * clock is moved for a preview (lib/clock.ts). The refusal to send, or null to go ahead.
 */
export const refuseWhilePreviewing = (): Response | null =>
  previewing() ? Response.json({ error: "Previewing another time (NEXT_PUBLIC_PREVIEW_NOW): scheduled jobs are off" }, { status: 503 }) : null;
