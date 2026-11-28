"use client";

import { useMemo, useState } from "react";
import type { SessionMeta } from "@/lib/session/types";
import { quietStretches } from "@/lib/timing/session-clock";
import { useClock, type Speed } from "./use-clock";
import { useLiveClock } from "./use-live-clock";
import { REACTION_MS, syncPoints, type SyncPoint } from "./sync";
import type { SessionLoader } from "./session-loader";

const NO_QUIET: [number, number][] = [];

/**
 * The dashboard's clock: the replay's (which can skip qualifying's breaks) or the live one, held
 * behind real time. Also lines it up with a video ("sync"): any move other than a nudge or
 * play/pause ends the sync.
 */
export function usePlayback({ meta, loader, live, initialTime }: { meta: SessionMeta; loader: SessionLoader; live: boolean; initialTime: number | null }) {
  const firstWindow = meta.source === "fixtures" ? meta.windows[0]?.from : null;
  const liveStatus = loader.live?.status ?? null;
  const latest = liveStatus?.lastSecond !== null && liveStatus?.lastSecond !== undefined ? (liveStatus.lastSecond + 1) * 1000 : null;
  // Over: past its scheduled end, and the relays have stopped (30 minutes after it, by then).
  const sessionEnd = Date.parse(meta.session.date_end);
  const finished = live && liveStatus !== null && liveStatus.relaysAlive === 0 && liveStatus.now > sessionEnd;
  const quiet = useMemo(() => (meta.kind === "qualifying" ? quietStretches(meta.raceControl, meta.laps) : []), [meta.kind, meta.raceControl, meta.laps]);
  const [skipBreaks, setSkipBreaks] = useState(true);
  const replayClock = useClock(meta.span, initialTime ?? (firstWindow ? firstWindow + 15_000 : meta.span.start), skipBreaks ? quiet : NO_QUIET);
  const liveClock = useLiveClock(latest, live);
  const clock = live ? liveClock : replayClock;
  const points = useMemo(() => syncPoints(meta.kind, meta.laps, meta.raceControl, meta.session.session_name), [meta.kind, meta.laps, meta.raceControl, meta.session.session_name]);
  // The point the replay was synced to, while it still is.
  const [synced, setSynced] = useState<SyncPoint | null>(null);
  const seek = (to: number) => {
    setSynced(null);
    clock.seek(to);
  };
  const setSpeed = (speed: Speed) => {
    if (speed !== clock.speed) setSynced(null);
    clock.setSpeed(speed);
  };
  const syncTo = (point: SyncPoint) => {
    if (live) liveClock.syncTo(point.t + REACTION_MS);
    else {
      replayClock.seek(point.t + REACTION_MS);
      replayClock.setSpeed(1);
      replayClock.setPlaying(true);
    }
    setSynced(point);
  };
  const nudge = (ms: number) => (live ? liveClock.nudge(ms) : replayClock.seek(replayClock.t + ms));
  // Live, the scrubber ends at the newest data.
  const scrubEnd = live ? Math.max(latest ?? clock.t, clock.t) : meta.span.end;
  return { clock, liveClock, liveStatus, finished, sessionEnd, quiet, skipBreaks, setSkipBreaks, points, synced, seek, setSpeed, syncTo, nudge, scrubEnd };
}

export type Playback = ReturnType<typeof usePlayback>;
