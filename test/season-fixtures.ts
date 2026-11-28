import type { Driver, Lap, PitRow, PositionRow, SessionResult, Stint } from "@/lib/openf1/types";
import { qualifyingDigest } from "@/lib/season/car-pace";
import { raceDigest, type RaceInput } from "@/lib/season/race-digest";
import { fixture, raceControl } from "./fixtures";

type SessionInfo = { session_key: number; meeting_key: number; date_start: string };

/** A recorded qualifying, as its season digest. */
export const qualifyingFixture = (slug: string) => qualifyingDigest(fixture<SessionInfo>(slug, "session"), fixture<Driver[]>(slug, "drivers"), fixture<SessionResult[]>(slug, "session_result"));

/** A recorded race, as the input its season digest is made from. */
export function raceInputFixture(slug: string): RaceInput {
  const laps = fixture<Lap[]>(slug, "laps");
  const ends = laps.filter((lap) => lap.date_start && lap.lap_duration !== null).map((lap) => Date.parse(lap.date_start!) + lap.lap_duration! * 1000);
  return {
    session: fixture<SessionInfo>(slug, "session"),
    drivers: fixture<Driver[]>(slug, "drivers"),
    results: fixture<SessionResult[]>(slug, "session_result"),
    laps,
    stints: fixture<Stint[]>(slug, "stints"),
    raceControl: raceControl(slug),
    pits: fixture<PitRow[]>(slug, "pit"),
    positions: fixture<PositionRow[]>(slug, "position").sort((first, second) => Date.parse(first.date) - Date.parse(second.date)),
    span: { start: Math.min(...ends), end: Math.max(...ends) },
  };
}

/** A recorded race, as its season digest. */
export const raceFixture = (slug: string) => raceDigest(raceInputFixture(slug));
