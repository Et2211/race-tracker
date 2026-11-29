"use client";

import { useEffect } from "react";

/**
 * Keeps the screen awake while `active` (a live session open, or a replay playing), with the
 * browser's Screen Wake Lock. The browser lets the lock go when the tab is hidden, so it is taken
 * again when the page is visible again. Where the API is missing or the request is refused
 * (battery saver, an embedding page's policy), the screen sleeps as usual.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let asking = false;
    let stopped = false;
    const take = async () => {
      if (lock || asking || document.visibilityState !== "visible") return;
      asking = true;
      try {
        const taken = await navigator.wakeLock.request("screen");
        if (stopped) {
          void taken.release();
          return;
        }
        lock = taken;
        taken.addEventListener("release", () => {
          if (lock === taken) lock = null;
        });
      } catch {
        // Refused: the screen sleeps as usual.
      } finally {
        asking = false;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void take();
    };
    void take();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void lock?.release();
      lock = null;
    };
  }, [active]);
}
