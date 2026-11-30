import { now } from "@/lib/clock";
import type { Meeting, Session } from "@/lib/openf1/types";
/** The session picker's data: past race, sprint and qualifying sessions by season and meeting. */
export type CatalogSession = {
  sessionKey: number;
  name: string;
  type: string;
  dateStart: string;
  dateEnd: string;
  /** Ended long enough ago for OpenF1's data to be final. */
  available: boolean;
  /** Not started yet; listed from the published calendar. */
  upcoming: boolean;
  /** Already downloaded into the store, so it opens without contacting OpenF1. */
  downloaded: boolean;
  /** Practice: not stored for good; a replay is kept for a week after someone first opens it (practice-store.ts). */
  notStored?: boolean;
};
export type CatalogMeeting = {
  meetingKey: number;
  name: string;
  circuit: string;
  circuitKey: number;
  dateStart: string;
  dateEnd: string;
  /** Cancelled rounds stay on the calendar, marked, with no sessions to open. */
  cancelled: boolean;
  sessions: CatalogSession[];
};
export type Catalog = {
  year: number;
  meetings: CatalogMeeting[];
  /** Pre-season testing: not a round, so kept apart; the homepage counts down to it. Missing from catalogs stored before it was added. */
  testing?: CatalogMeeting[];
  fetchedAt: string;
  source: "openf1" | "fixtures";
};

export const FIRST_YEAR = 2023;
export const PICKER_SESSIONS = ["Sprint Qualifying", "Sprint", "Qualifying", "Race"];
/** Practice: on the calendar, followed live, and opened as a replay that is kept for a week, not for good (owner's decision). */
export const isPractice = (session: { session_type?: string; type?: string }) => (session.session_type ?? session.type) === "Practice";

/** OpenF1 keeps adding results and pit data for a few hours after a session ends. */
export const SETTLE_MS = 3 * 60 * 60_000;
/**
 * When a session's replay opens, after its end. Stored sessions wait until OpenF1 has settled, so
 * what is kept is complete. Practice opens when live coverage stops, 30 minutes after the end:
 * until it has settled each opening builds it afresh, and only then is it kept (for a week).
 */
export const replayAfter = (practice: boolean) => (practice ? 30 * 60_000 : SETTLE_MS);

const isTesting = (meeting: Meeting) => /testing/i.test(meeting.meeting_name);

/** A season's meetings and sessions as the picker and homepage list them (practice included, live only). */
export function buildCatalog(year: number, meetings: Meeting[], sessions: Session[], source: Catalog["source"]): Catalog {
  const listed = (meeting: Meeting): CatalogMeeting => ({
    meetingKey: meeting.meeting_key,
    name: meeting.meeting_name,
    circuit: meeting.circuit_short_name,
    circuitKey: meeting.circuit_key,
    dateStart: meeting.date_start,
    dateEnd: meeting.date_end ?? meeting.date_start,
    cancelled: Boolean(meeting.is_cancelled),
    sessions: sessions
      .filter((session) => session.meeting_key === meeting.meeting_key && (PICKER_SESSIONS.includes(session.session_name) || isPractice(session)) && !session.is_cancelled && !meeting.is_cancelled)
      .sort((first, second) => Date.parse(first.date_start) - Date.parse(second.date_start))
      .map((session) => ({ sessionKey: session.session_key, name: session.session_name, type: session.session_type, dateStart: session.date_start, dateEnd: session.date_end, available: false, upcoming: false, downloaded: false, ...(isPractice(session) ? { notStored: true } : {}) })),
  });
  const inOrder = (first: CatalogMeeting, second: CatalogMeeting) => first.dateStart.localeCompare(second.dateStart);
  return {
    year,
    source,
    fetchedAt: new Date().toISOString(),
    meetings: meetings
      .filter((meeting) => !isTesting(meeting))
      .map(listed)
      .filter((meeting) => meeting.sessions.length > 0 || meeting.cancelled)
      .sort(inOrder),
    testing: meetings
      .filter(isTesting)
      .map(listed)
      .filter((meeting) => meeting.sessions.length > 0)
      .sort(inOrder),
  };
}

/** Marks each session upcoming, available (final, so downloadable) and downloaded, as of now. */
export function withStatus(catalog: Catalog, isDownloaded: (sessionKey: number) => boolean): Catalog {
  const at = now();
  for (const meeting of [...catalog.meetings, ...(catalog.testing ?? [])]) {
    for (const session of meeting.sessions) {
      session.upcoming = Date.parse(session.dateStart) > at;
      session.available = Date.parse(session.dateEnd) + replayAfter(isPractice(session)) < at;
      session.downloaded = isDownloaded(session.sessionKey);
    }
  }
  return catalog;
}

/** The circuit a session is held at, from a season's calendar, or null when it isn't on it. */
export const circuitIn = (catalog: Catalog, sessionKey: number): number | null =>
  catalog.meetings.find((meeting) => meeting.sessions.some((session) => session.sessionKey === sessionKey))?.circuitKey ?? null;
