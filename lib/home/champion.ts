import type { CatalogMeeting, CatalogSession } from "@/lib/session/catalog";

/** The season's last points-scoring session as scheduled: the last round's race (or sprint, if that is all it has). */
export function finalScoring(meetings: CatalogMeeting[]): { meeting: CatalogMeeting; session: CatalogSession } | null {
  for (const meeting of [...meetings].reverse()) {
    if (meeting.cancelled) continue;
    const session = [...meeting.sessions].reverse().find((candidate) => candidate.type === "Race");
    if (session) return { meeting, session };
  }
  return null;
}

/**
 * Whether the standings are the final ones, so their leader is the champion: they were worked
 * out after the season's last points-scoring session. Until that session's results are in, the
 * leader is only the leader (the title can still change hands in the last race).
 */
export function standingsFinal(meetings: CatalogMeeting[], standings: { after: string } | null): boolean {
  const last = finalScoring(meetings);
  return Boolean(last && standings && standings.after === `${last.meeting.name} ${last.session.name}`);
}
