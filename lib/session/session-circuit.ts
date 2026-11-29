import "server-only";
import { cacheLife } from "next/cache";
import { circuitIn, FIRST_YEAR } from "./catalog";
import { getCatalog } from "./source";

/**
 * The circuit a session is held at, for drawing it while the session loads. Looks through the
 * calendars newest first (a session never moves circuit, so the answer is kept for days).
 */
export async function sessionCircuit(sessionKey: number): Promise<number | null> {
  "use cache";
  cacheLife("days");
  try {
    for (let year = new Date().getUTCFullYear(); year >= FIRST_YEAR; year--) {
      const circuit = circuitIn(await getCatalog(year, new Set()), sessionKey);
      if (circuit !== null) return circuit;
    }
  } catch {
    // No calendar to hand (OpenF1 down, nothing stored): a random circuit will do.
  }
  return null;
}
