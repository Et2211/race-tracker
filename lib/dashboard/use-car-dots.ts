"use client";

import { useMemo } from "react";
import type { CarDot } from "./model";
import type { StaticView } from "./snapshot";
import { traceAt, type TelemetryIndex } from "@/lib/session/telemetry";
import { toMap } from "@/lib/track/map";

/** Where each running car is on the map at `time`, recomputed every frame; retired cars are left off. */
export function useCarDots(telemetry: TelemetryIndex, transform: StaticView["transform"], time: number, version: number, retired: number[]): CarDot[] {
  return useMemo(() => {
    if (!transform) return [];
    const dots: CarDot[] = [];
    const gone = new Set(retired);
    for (const [driver, trace] of telemetry.traces) {
      if (gone.has(driver)) continue;
      const position = traceAt(trace, time);
      if (position) dots.push({ driver, ...toMap(transform, position) });
    }
    return dots;
    // `version` changes as telemetry loads into the same index.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [telemetry, transform, time, version, retired]);
}
