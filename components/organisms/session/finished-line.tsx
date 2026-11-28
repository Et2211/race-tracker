"use client";
import Link from "next/link";
import { useNow } from "@/lib/hooks/use-now";
import { localTime } from "@/lib/live/local-time";
import { buttonClass } from "@/components/atoms/button";
import styles from "./finished-line.module.css";

/** In place of the live status once the session is over: when the replay is ready, a link to it. */
export function FinishedLine({ sessionKey, replayAt }: { sessionKey: number; replayAt: number }) {
  const now = useNow(10_000);
  return (
    <div role="status" className={styles.status}>
      <strong>Session finished</strong>
      {now !== null && (now >= replayAt ? (
        <Link href={`/session/${sessionKey}`} className={buttonClass("seg")}>Watch the replay →</Link>
      ) : (
        <span className="muted">Replay ready at {localTime(replayAt, now)}</span>
      ))}
    </div>
  );
}
