"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { NotLive } from "@/lib/live/not-live";
import { useNow } from "@/lib/hooks/use-now";
import { localTime } from "@/lib/live/local-time";
import { buttonClass } from "@/components/atoms/button";
import styles from "./not-live-panel.module.css";

/**
 * A live link that cannot open live: before live timing opens, it waits and connects by itself;
 * after the session, it waits for the replay and goes there by itself.
 */
export function NotLivePanel({ why, sessionKey, onRetry }: { why: NotLive; sessionKey: number; onRetry: () => void }) {
  const router = useRouter();
  const now = useNow(10_000);
  const replayReady = why.code === "ended" && now !== null && now >= why.replayAt;
  useEffect(() => {
    // Timers past ~24 days overflow and fire at once: nothing is scheduled that far ahead.
    const later = (ms: number, run: () => void) => (ms < 2 ** 31 - 1 ? setTimeout(run, Math.max(0, ms)) : undefined);
    let id: ReturnType<typeof setTimeout> | undefined;
    if (why.code === "ended") id = later(why.replayAt - Date.now(), () => router.replace(`/session/${sessionKey}`));
    // A little after opening (the server keeps its answer for 30 s), and never in a tight loop.
    if (why.code === "upcoming") id = later(Math.max(15_000, why.opensAt - Date.now() + 5_000), onRetry);
    return () => clearTimeout(id);
  }, [why, router, sessionKey, onRetry]);

  if (why.code === "ended") {
    return (
      <>
        <h2>This session has ended</h2>
        <p className="note">{replayReady ? "Opening the replay…" : now !== null ? `The replay will be ready at ${localTime(why.replayAt, now)}. This page will open it then.` : ""}</p>
        <Link href="/" className={buttonClass("tab", styles.back)}>← All sessions</Link>
      </>
    );
  }
  if (why.code === "upcoming") {
    return (
      <>
        <h2>This session hasn&apos;t started yet</h2>
        <p className="note">{now !== null ? `Live timing opens at ${localTime(why.opensAt, now)}, 20 minutes before the start. This page will connect by itself.` : ""}</p>
        <Link href="/" className={buttonClass("tab", styles.back)}>← All sessions</Link>
      </>
    );
  }
  return (
    <>
      <h2>This session isn&apos;t live right now</h2>
      <Link href="/" className={buttonClass("tab", styles.back)}>← All sessions</Link>
    </>
  );
}
