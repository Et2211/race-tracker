import type { Driver, Lap, PitRow, RaceControl, SessionResult, Stint } from "@/lib/openf1/types";
import { driverPace, neutralisedPeriods } from "@/lib/driver/pace";

/**
 * One race, reduced to what the season's head-to-heads need: each driver's result and their clean
 * laps. Clean laps use the race pace rules (no lap 1, pit in- or out-lap, safety car, VSC or red
 * flag, lap over 7% off the driver's best, or deleted lap), so a teammate comparison only counts
 * laps where both were actually racing. Stored per session, like the qualifying digest.
 */
export type RaceDigest = {
  version: 1;
  sessionKey: number;
  meetingKey: number;
  /** When the race started, ISO. */
  date: string;
  drivers: {
    number: number;
    code: string;
    team: string;
    colour: string;
    /** Classified position; null when not classified (retired, didn't start, disqualified). */
    position: number | null;
    status: "finished" | "retired" | "did not start" | "disqualified";
    /** Laps completed. */
    laps: number | null;
    /** Clean laps: lap number to its time (seconds) and the tyre compound, null where not known. */
    clean: Record<number, { time: number; compound: string | null }>;
  }[];
};

export type RaceInput = {
  session: { session_key: number; meeting_key: number; date_start: string };
  drivers: Driver[];
  results: SessionResult[];
  laps: Lap[];
  stints?: Stint[];
  raceControl: RaceControl[];
  pits: PitRow[];
  span: { start: number; end: number };
};

const statusOf = (result: SessionResult): RaceDigest["drivers"][number]["status"] =>
  result.dsq ? "disqualified" : result.dns ? "did not start" : result.dnf || result.position === null ? "retired" : "finished";

export function raceDigest(race: RaceInput): RaceDigest {
  const byNumber = new Map(race.drivers.map((driver) => [driver.driver_number, driver]));
  const neutral = neutralisedPeriods(race.raceControl);
  return {
    version: 1,
    sessionKey: race.session.session_key,
    meetingKey: race.session.meeting_key,
    date: race.session.date_start,
    drivers: race.results
      .filter((result) => byNumber.get(result.driver_number)?.team_name)
      .map((result) => {
        const driver = byNumber.get(result.driver_number)!;
        const status = statusOf(result);
        const pace = driverPace(race.laps, race.stints ?? null, race.raceControl, race.pits, neutral, result.driver_number, race.span.end);
        const clean = Object.fromEntries(pace.laps.filter((lap) => lap.status === "clean" && !lap.deleted).map((lap) => [lap.lap, { time: lap.time, compound: lap.compound }]));
        return {
          number: result.driver_number,
          code: driver.name_acronym,
          team: driver.team_name!,
          colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
          position: status === "finished" ? result.position : null,
          status,
          laps: result.number_of_laps,
          clean,
        };
      }),
  };
}
