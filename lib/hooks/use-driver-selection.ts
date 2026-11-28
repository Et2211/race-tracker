"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * The selected driver. Clicking a driver selects it, clicking it again or anywhere that is not a
 * driver clears it, and so does Escape. Clicks inside `[data-keeps-selection]` (the replay controls,
 * the driver focus panel) keep it, so the driver can be followed while playing. `select` is stable,
 * so memoised tables don't re-render for it.
 */
export function useDriverSelection() {
  const [selected, setSelected] = useState<number | null>(null);
  const select = useCallback((driver: number) => setSelected((current) => (current === driver ? null : driver)), []);
  useEffect(() => {
    if (selected === null) return;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-driver], [data-keeps-selection]")) setSelected(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [selected]);
  return { selected, select };
}
