import type { CatalogMeeting, CatalogSession } from "@/lib/session/catalog";

/** How the calendar names a session on its chip ("Quali", "FP1"). */
const SHORT: Record<string, string> = { Race: "Race", Sprint: "Sprint", Qualifying: "Quali", "Sprint Qualifying": "Sprint quali", "Practice 1": "FP1", "Practice 2": "FP2", "Practice 3": "FP3" };
export const shortSessionName = (name: string) => SHORT[name] ?? name;

const WATCH: Record<string, string> = { Race: "Watch the race", Sprint: "Watch the sprint", Qualifying: "Watch qualifying", "Sprint Qualifying": "Watch sprint qualifying" };
/** The words on a round's main button: "Watch the race", "Watch qualifying"… */
export const watchLabel = (name: string) => WATCH[name] ?? `Watch ${name}`;

/** A meeting's dates, "11–13 Sept", or across months "30 Sept – 2 Oct" (UTC). */
export function dateRange(start: string, end: string): string {
  const startDate = new Date(start);
  const date = new Date(end);
  const day = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", timeZone: "UTC" });
  const month = (date: Date) => date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  return month(startDate) === month(date) ? `${day(startDate)}–${day(date)} ${month(date)}` : `${day(startDate)} ${month(startDate)} – ${day(date)} ${month(date)}`;
}

/** How long after a session ends it can still be watched live (the relays keep going that long). */
export const LIVE_AFTER_END_MS = 30 * 60_000;

/**
 * What a session's chip offers: its replay once available; the live view while it runs and for
 * half an hour after; otherwise nothing yet (not run, or results not final).
 */
export function sessionChipState(session: CatalogSession, now: number): "replay" | "live" | "unavailable" {
  if (session.available) return "replay";
  if (!session.upcoming && Date.parse(session.dateEnd) + LIVE_AFTER_END_MS > now) return "live";
  return "unavailable";
}

/** The session a round's main button opens: the race once it is available, otherwise the latest session that is. */
export function mainSession(meeting: Pick<CatalogMeeting, "sessions">): CatalogSession | null {
  const open = meeting.sessions.filter((session) => session.available);
  return open.find((session) => session.name === "Race") ?? open.at(-1) ?? null;
}

/** A round's main button: watch its main session, or say why there is nothing to watch yet. */
export function roundAction(meeting: Pick<CatalogMeeting, "sessions">): { kind: "watch"; session: CatalogSession; label: string } | { kind: "off"; text: string } {
  const main = mainSession(meeting);
  if (main) return { kind: "watch", session: main, label: watchLabel(main.name) };
  return { kind: "off", text: meeting.sessions.some((session) => session.upcoming) ? "Not run yet" : "Results not final yet" };
}

/** "24 rounds", with " · 1 cancelled" when any were. */
export function roundsSummary(meetings: Pick<CatalogMeeting, "cancelled">[]): string {
  const cancelled = meetings.filter((meeting) => meeting.cancelled).length;
  return `${meetings.length - cancelled} rounds${cancelled ? ` · ${cancelled} cancelled` : ""}`;
}
