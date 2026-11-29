"use client";

import { useState } from "react";
import { useSession } from "@/lib/replay/use-session";
import { SessionShell } from "./session-shell";

/** A finished session, replayed from stored data; `initialTime` opens it at a moment (the page's ?t=). */
export function SessionDashboard({ sessionKey, initialTime, circuitKey }: { sessionKey: number; initialTime: number | null; circuitKey: number | null }) {
  const [playhead, setPlayhead] = useState<number | null>(initialTime);
  const loader = useSession(sessionKey, playhead);
  return <SessionShell loader={loader} sessionKey={sessionKey} initialTime={initialTime} onPlayhead={setPlayhead} live={false} circuitKey={circuitKey} />;
}
