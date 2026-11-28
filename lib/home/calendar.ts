import type { CatalogMeeting, CatalogSession } from "@/lib/session/catalog";

/** How the calendar names a session on its chip ("Quali", "FP1"). */
const SHORT: Record<string, string> = { Race: "Race", Sprint: "Sprint", Qualifying: "Quali", "Sprint Qualifying": "Sprint quali", "Practice 1": "FP1", "Practice 2": "FP2", "Practice 3": "FP3" };
export const shortSessionName = (name: string) => SHORT[name] ?? name;

const WATCH: Record<string, string> = { Race: "Watch the race", Sprint: "Watch the sprint", Qualifying: "Watch qualifying", "Sprint Qualifying": "Watch sprint qualifying" };
/** The words on a round's main button: "Watch the race", "Watch qualifying"… */
export const watchLabel = (name: string) => WATCH[name] ?? `Watch ${name}`;

/** A meeting's dates, "11–13 Sept", or across months "30 Sept – 2 Oct" (UTC). */
export function dateRange(start: string, end: string): string {
  const a = new Date(start);
  const b = new Date(end);
  const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "UTC" });
  const month = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  return month(a) === month(b) ? `${day(a)}–${day(b)} ${month(b)}` : `${day(a)} ${month(a)} – ${day(b)} ${month(b)}`;
}

/** How long after a session ends it can still be watched live (the relays keep going that long). */
export const LIVE_AFTER_END_MS = 30 * 60_000;

/**
 * What a session's chip offers: its replay once available; the live view while it runs and for
 * half an hour after; otherwise nothing yet (not run, or results not final).
 */
export function sessionChipState(s: CatalogSession, now: number): "replay" | "live" | "unavailable" {
  if (s.available) return "replay";
  if (!s.upcoming && Date.parse(s.dateEnd) + LIVE_AFTER_END_MS > now) return "live";
  return "unavailable";
}

/** The session a round's main button opens: the race once it is available, otherwise the latest session that is. */
export function mainSession(m: Pick<CatalogMeeting, "sessions">): CatalogSession | null {
  const open = m.sessions.filter((s) => s.available);
  return open.find((s) => s.name === "Race") ?? open.at(-1) ?? null;
}

/** A round's main button: watch its main session, or say why there is nothing to watch yet. */
export function roundAction(m: Pick<CatalogMeeting, "sessions">): { kind: "watch"; session: CatalogSession; label: string } | { kind: "off"; text: string } {
  const main = mainSession(m);
  if (main) return { kind: "watch", session: main, label: watchLabel(main.name) };
  return { kind: "off", text: m.sessions.some((s) => s.upcoming) ? "Not run yet" : "Results not final yet" };
}

/** "24 rounds", with " · 1 cancelled" when any were. */
export function roundsSummary(meetings: Pick<CatalogMeeting, "cancelled">[]): string {
  const cancelled = meetings.filter((m) => m.cancelled).length;
  return `${meetings.length - cancelled} rounds${cancelled ? ` · ${cancelled} cancelled` : ""}`;
}
