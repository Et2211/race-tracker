"use client";

import { useRouter } from "next/navigation";
import { memo, useEffect, useId, useState } from "react";
import { FIRST_YEAR, type Catalog } from "@/lib/session/catalog";
import { buttonClass } from "@/components/atoms/button";
import styles from "./session-picker.module.css";

/** "Sat 22 Nov, 04:00 UTC". UTC so the server and every viewer agree. */
const formatWhen = (iso: string) => {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return `${day}, ${date.toISOString().slice(11, 16)} UTC`;
};

/** Season, then Grand Prix, then session. Navigates to the chosen session. */
export const SessionPicker = memo(function SessionPicker({ label, current }: { label: string; current?: { year: number; meetingKey: number; sessionKey: number } }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(!current);
  const [years, setYears] = useState<number[] | null>(null);
  const [chosenYear, setYear] = useState<number | null>(current?.year ?? null);
  const year = chosenYear ?? years?.[0] ?? null;
  const [catalogs, setCatalogs] = useState<Record<number, Catalog>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const catalog = year !== null ? (catalogs[year] ?? null) : null;
  const error = year !== null ? (errors[year] ?? null) : null;

  useEffect(() => {
    if (!open || years) return;
    let cancelled = false;
    fetch("/api/catalog")
      .then((response) => response.json())
      .then((body: { years: number[] }) => !cancelled && setYears(body.years))
      .catch(() => !cancelled && setYears(current ? [current.year] : [FIRST_YEAR]));
    return () => {
      cancelled = true;
    };
  }, [open, years, current]);
  const [meetingKey, setMeetingKey] = useState<number | null>(current?.meetingKey ?? null);
  const [sessionKey, setSessionKey] = useState<number | null>(current?.sessionKey ?? null);

  useEffect(() => {
    if (!open || year === null || catalogs[year]) return;
    let cancelled = false;
    fetch(`/api/catalog/${year}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body?.error ?? `HTTP ${response.status}`);
        if (!cancelled) setCatalogs((current) => ({ ...current, [year]: body as Catalog }));
      })
      .catch((error: unknown) => {
        if (!cancelled) setErrors((current) => ({ ...current, [year]: error instanceof Error ? error.message : String(error) }));
      });
    return () => {
      cancelled = true;
    };
  }, [year, open, catalogs]);

  const meeting = catalog?.meetings.find((meeting) => meeting.meetingKey === meetingKey) ?? null;
  const sessions = meeting?.sessions ?? [];
  const session = sessions.find((session) => session.sessionKey === sessionKey) ?? null;

  return (
    <div className={styles.row}>
      <button className={buttonClass("picker")} aria-expanded={open} aria-controls={`${id}-panel`} onClick={() => setOpen((wasOpen) => !wasOpen)}>
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div id={`${id}-panel`} role="group" aria-label="Choose a session" className={styles.row}>
          <label className="sr-only" htmlFor={`${id}-year`}>Season</label>
          <select id={`${id}-year`} className={buttonClass("picker")} value={year ?? ""} disabled={!years} onChange={(event) => { setYear(Number(event.target.value)); setMeetingKey(null); setSessionKey(null); }}>
            {!years && <option value="">Loading…</option>}
            {(years ?? []).map((season) => <option key={season} value={season}>{season}</option>)}
          </select>
          <label className="sr-only" htmlFor={`${id}-meeting`}>Grand Prix</label>
          <select id={`${id}-meeting`} className={buttonClass("picker")} value={meetingKey ?? ""} disabled={!catalog} onChange={(event) => { setMeetingKey(Number(event.target.value)); setSessionKey(null); }}>
            <option value="" disabled>{catalog ? "Grand Prix" : error ? "Could not load" : "Loading…"}</option>
            {catalog?.meetings.map((meeting) => <option key={meeting.meetingKey} value={meeting.meetingKey} disabled={meeting.cancelled}>{meeting.name} · {meeting.circuit}{meeting.cancelled ? " (cancelled)" : ""}</option>)}
          </select>
          <label className="sr-only" htmlFor={`${id}-session`}>Session</label>
          <select id={`${id}-session`} className={buttonClass("picker")} value={sessionKey ?? ""} disabled={!meeting} onChange={(event) => setSessionKey(Number(event.target.value))}>
            <option value="" disabled>Session</option>
            {sessions.map((session) => (
              <option key={session.sessionKey} value={session.sessionKey} disabled={!session.available}>
                {session.name}
                {session.upcoming
                  ? ` · not run yet, ${formatWhen(session.dateStart)}`
                  : !session.available
                    ? " · results not final yet"
                    : session.notStored
                      ? " · takes about 30 s to load"
                      : session.downloaded
                        ? " · downloaded"
                        : " · downloads in about 1½ min"}
              </option>
            ))}
          </select>
          <button className={buttonClass("seg", styles.open)} disabled={!session?.available} onClick={() => session && router.push(`/session/${session.sessionKey}`)}>
            Open
          </button>
          {error && <span className="note" role="alert">Season list unavailable: {error}</span>}
          {catalog?.source === "fixtures" && <span className="note">Offline mode: only the recorded sessions are listed.</span>}
        </div>
      )}
    </div>
  );
});
