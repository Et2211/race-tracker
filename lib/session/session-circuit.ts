import "server-only";
import { currentYear } from "@/lib/clock";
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
  // Next season's calendar too, once published (its sessions are on the calendar from December).
  for (let year = currentYear() + 1; year >= FIRST_YEAR; year--) {
    // A season that can't be listed (OpenF1 down, nothing stored) is skipped, not the end of the search.
    const catalog = await getCatalog(year, new Set()).catch(() => null);
    const circuit = catalog ? circuitIn(catalog, sessionKey) : null;
    if (circuit !== null) return circuit;
  }
  // Not on any calendar to hand: the loader draws a random circuit.
  return null;
}
