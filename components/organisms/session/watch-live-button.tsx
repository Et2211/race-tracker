"use client";

import Link from "next/link";
import { useNow } from "@/lib/hooks/use-now";
import type { Session } from "@/lib/openf1/types";
import { pillClass } from "@/components/atoms/pill";
import { LiveDot } from "@/components/atoms/live-dot";

/** Shown on a replay while the session is actually on: from 20 minutes before to 30 minutes after. */
export function WatchLiveButton({ session }: { session: Pick<Session, "session_key" | "date_start" | "date_end"> }) {
  const now = useNow(30_000);
  if (now === null) return null;
  const on = now >= Date.parse(session.date_start) - 20 * 60_000 && now < Date.parse(session.date_end) + 30 * 60_000;
  if (!on) return null;
  return (
    <Link href={`/live/${session.session_key}`} className={pillClass("live", { link: true })}>
      <LiveDot /> Watch live
    </Link>
  );
}
