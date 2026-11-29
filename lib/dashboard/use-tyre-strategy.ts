import { useMemo } from "react";
import { alignStints } from "@/lib/driver/stints";
import type { SessionMeta } from "@/lib/session/types";
import type { StrategyDigest } from "@/lib/season/strategy";
import { currentTyres, type CurrentTyre } from "./current-tyres";
import type { Snapshot } from "./model";
import { strategyAt } from "./strategy-at";

/**
 * A race's tyres at the snapshot: every driver's stints so far (the tyre strategy dialog) and the
 * set each car is on (the leaderboard). Null outside races, and for stored races from before tyres
 * were kept.
 */
export function useTyreStrategy(meta: SessionMeta, snapshot: Snapshot, live: boolean): { strategy: StrategyDigest; tyres: Map<number, CurrentTyre> } | null {
  const { session, drivers, pits, raceControl, laps } = meta;
  const stints = useMemo(() => (meta.stints ? alignStints(meta.stints, laps) : null), [meta.stints, laps]);
  const { race: rows, retired, beforeStart, totalLaps, t: time } = snapshot;
  return useMemo(() => {
    if (!stints || !rows) return null;
    const strategy = strategyAt({ sessionKey: session.session_key, drivers, rows, retired, stints, pits, raceControl, totalLaps: live ? null : totalLaps, beforeStart, time });
    return { strategy, tyres: currentTyres(strategy, stints, beforeStart) };
  }, [stints, rows, session.session_key, drivers, retired, pits, raceControl, live, totalLaps, beforeStart, time]);
}
