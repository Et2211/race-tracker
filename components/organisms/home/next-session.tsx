"use client";

import Link from "next/link";
import { buttonClass } from "@/components/atoms/button";
import { LiveDot } from "@/components/atoms/live-dot";
import { ChipRow } from "@/components/molecules/chip-row";
import { Countdown, type CountdownParts } from "@/components/molecules/countdown";
import { SessionChip } from "@/components/molecules/session-chip";
import { TrackOutline } from "@/components/molecules/track-outline";
import type { HomeData } from "@/lib/home/data";
import { pickNext } from "@/lib/home/next";
import { useNow } from "@/lib/hooks/use-now";
import { Hero } from "./hero";

type Next = NonNullable<HomeData["next"]>;

/** Where a session stands against the viewer's clock (null before it is known, on the server). */
export function sessionTiming(session: Next["session"], now: number | null) {
  const start = Date.parse(session.dateStart);
  const end = Date.parse(session.dateEnd);
  const live = now !== null && now >= start && now < end;
  // Ended, but still the session shown (until 30 minutes after its end, while live data still comes in).
  const finished = now !== null && now >= end;
  // The live view has data from 20 minutes before the start (the relays start then).
  const watchable = now !== null && now >= start - 20 * 60_000 && now < end + 30 * 60_000;
  const left = now === null ? null : Math.max(0, start - now);
  const parts: CountdownParts | null = left === null ? null : { d: Math.floor(left / 86_400_000), h: Math.floor(left / 3_600_000) % 24, m: Math.floor(left / 60_000) % 60, s: Math.floor(left / 1000) % 60 };
  const when =
    now === null
      ? new Date(start).toUTCString().replace(":00 GMT", " UTC").slice(0, -4)
      : new Date(start).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
  return { live, finished, watchable, parts, when };
}

/**
 * The next session with a countdown, in the viewer's time zone. The page may be a few minutes
 * old (it is cached), so the next session is picked again here, against the viewer's clock: one
 * that has ended moves on to the following one rather than counting down to zero.
 */
export function NextSession({ next: initial, meetings }: { next: Next; meetings: HomeData["meetings"] }) {
  const now = useNow();
  const next = now === null ? initial : pickNext(meetings, now);
  if (!next) return <Hero titleId="next-title" eyebrow="Season complete" title="That's the season" sub="Every session is in the calendar below." />;
  const { meeting, session } = next;
  const { live, finished, watchable: onAir, parts, when } = sessionTiming(session, now);
  // Testing isn't followed live (no relay starts for it).
  const watchable = onAir && !meeting.testing;
  return (
    <Hero
      titleId="next-title"
      eyebrow={<>{live ? "On track now" : finished ? "Just finished" : "Next session"}{meeting.testing ? " · Pre-season testing" : meeting.round ? ` · Round ${meeting.round}` : ""}</>}
      title={meeting.name}
      sub={<>{session.name} · {meeting.circuit}</>}
      meta={when}
      figure={meeting.shape && <TrackOutline shape={meeting.shape} circuit={meeting.circuit} />}
    >
      {watchable && (
        <Link href={`/live/${session.sessionKey}`} className={buttonClass("cta")}>
          <LiveDot /> Watch live
        </Link>
      )}
      {live || finished ? <p className="note" style={{ marginTop: 8 }}>{meeting.testing ? "Testing isn't followed live here." : "The full replay is ready a few hours after the session ends."}</p> : <Countdown parts={parts} />}
      <ChipRow>
        {meeting.sessions.map((candidate) => <SessionChip key={candidate.sessionKey} session={candidate} state="unavailable" long current={candidate.sessionKey === session.sessionKey} />)}
      </ChipRow>
    </Hero>
  );
}
