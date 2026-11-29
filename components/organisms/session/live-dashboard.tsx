"use client";

import { useState } from "react";
import { useLiveSession } from "@/lib/replay/use-live";
import { SessionShell } from "./session-shell";

/** A session while it runs, from OpenF1's real-time feed (relayed and stored by the server). */
export function LiveDashboard({ sessionKey, circuitKey }: { sessionKey: number; circuitKey: number | null }) {
  const [playhead, setPlayhead] = useState<number | null>(null);
  const loader = useLiveSession(sessionKey, playhead);
  return <SessionShell loader={loader} sessionKey={sessionKey} initialTime={null} onPlayhead={setPlayhead} live circuitKey={circuitKey} />;
}
