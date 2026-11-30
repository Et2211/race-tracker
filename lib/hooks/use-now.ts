"use client";

import { now } from "@/lib/clock";
import { useSyncExternalStore } from "react";

/**
 * The current time, ticking every `ms`. Null during server rendering and hydration, so times
 * shown in the viewer's own time zone never mismatch the server's HTML.
 */
export function useNow(ms = 1000): number | null {
  return useSyncExternalStore(
    (notify) => {
      const id = setInterval(notify, ms);
      return () => clearInterval(id);
    },
    () => Math.floor(now() / ms) * ms,
    () => null,
  );
}
