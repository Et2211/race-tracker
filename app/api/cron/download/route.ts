import { connection } from "next/server";
import { dueSessions, finishAttempt, startAttempt } from "@/lib/session/calendar";
import { standingsAfter } from "@/lib/session/championship";
import { refreshSeason } from "@/lib/home/data";
import { cronAuthorized } from "@/lib/session/cron-auth";
import { refuseWhilePreviewing } from "@/lib/session/preview-guard";
import { downloadSession } from "@/lib/session/download";
import { errorJson } from "@/lib/session/http";
import { supabaseConfigured } from "@/lib/storage/supabase";

export const maxDuration = 300;

/** Stop starting new work after this, to finish well inside the 300 s limit. */
const BUDGET_MS = 220_000;

/**
 * Called by the database job when `due_sessions()` returns anything: downloads due sessions,
 * oldest first, into the store. `?session=<key>` downloads one session regardless of the calendar.
 */
export async function GET(req: Request) {
  await connection();
  if (!cronAuthorized(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const refusal = refuseWhilePreviewing();
  if (refusal) return refusal;
  if (!supabaseConfigured()) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const started = Date.now();
  const only = new URL(req.url).searchParams.get("session");
  try {
    const due = only ? [{ session_key: Number(only), meeting_name: "", session_name: "", download_attempts: 0, date_end: "", year: 0 }] : await dueSessions();
    const results = [];
    for (const session of due) {
      const left = BUDGET_MS - (Date.now() - started);
      if (left < 60_000) break; // not enough time to make progress; the next run carries on
      try {
        if (!only) await startAttempt(session.session_key, session.download_attempts);
        const result = await downloadSession(session.session_key, left);
        if (!only) await finishAttempt(session.session_key, session.download_attempts, result.complete ? null : `Stopped after ${result.stored} of ${result.windows} windows (time limit); continues next run`);
        // A race or sprint changes the championship: fetch the table now (3 OpenF1 requests).
        if (result.complete && session.date_end && (session.session_name === "Race" || session.session_name === "Sprint")) await standingsAfter(session.session_key, session.date_end).catch(() => null);
        // The homepage's season summary: winners, outlines, standings.
        if (result.complete && session.year) await refreshSeason(session.year).catch(() => undefined);
        results.push({ ...result, name: `${session.meeting_name} ${session.session_name}`.trim() });
        if (!result.complete) break;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!only) await finishAttempt(session.session_key, session.download_attempts, message).catch(() => undefined);
        results.push({ sessionKey: session.session_key, error: message });
      }
    }
    return Response.json({ due: due.length, results, seconds: Math.round((Date.now() - started) / 1000) });
  } catch (error) {
    return errorJson(error);
  }
}
