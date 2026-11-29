import type { SessionResult } from "./types";

/** A classification's place as a number; null for none, or for a status code OpenF1 gives instead ("RT"). */
export const placeOf = (position: SessionResult["position"]): number | null => (typeof position === "number" && Number.isFinite(position) ? position : null);
