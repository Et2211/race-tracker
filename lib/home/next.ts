import type { HomeData } from "./data";

/** The first session still on or to come (a session stays "next" until 30 minutes after it ends, while it can be watched live). */
export function pickNext(meetings: HomeData["meetings"], now: number): HomeData["next"] {
  for (const meeting of meetings) {
    const session = meeting.sessions.find((session) => Date.parse(session.dateEnd) + 30 * 60_000 > now);
    if (session) return { meeting: meeting, session: session };
  }
  return null;
}
