import { alignStints } from "@/lib/driver/stints";
import type { Driver, Lap, PitRow, PositionRow, RaceControl, SessionResult, Stint } from "@/lib/openf1/types";
import { driverPace, neutralisedPeriods } from "@/lib/driver/pace";
import { passes, type Pass } from "@/lib/driver/passes";
import { retirements } from "@/lib/incident/retired";
import { placeOf } from "@/lib/openf1/place";

/**
 * One race, reduced to what the season's head-to-heads need: each driver's result and their clean
 * laps. Clean laps use the race pace rules (no lap 1, pit in- or out-lap, safety car, VSC or red
 * flag, lap over 7% off the driver's best, or deleted lap), so a teammate comparison only counts
 * laps where both were actually racing. Also each driver's racecraft: where they started, where
 * they were after lap 1, and the places they gained and lost, by why. Stored per session, like the
 * qualifying digest.
 */
export type PassCounts = Record<Pass["kind"], number>;

export type RaceDigest = {
  version: 3;
  sessionKey: number;
  meetingKey: number;
  /** When the race started, ISO. */
  date: string;
  drivers: {
    number: number;
    code: string;
    /** "Lando Norris". */
    name: string;
    team: string;
    colour: string;
    /** Classified position; null when not classified (retired, didn't start, disqualified). */
    position: number | null;
    status: "finished" | "retired" | "did not start" | "disqualified";
    /** Laps completed. */
    laps: number | null;
    /** Clean laps: lap number to its time (seconds) and the tyre compound, null where not known. */
    clean: Record<number, { time: number; compound: string | null }>;
    /** Place at the start (from the position feed), and at the end of the driver's lap 1; null where not known. */
    grid: number | null;
    lapOne: number | null;
    /**
     * Places gained (made) and lost, by why: on track, around a pit stop (either car in the pit
     * lane or just out of it), or from a car that was retiring.
     */
    passes: { made: PassCounts; lost: PassCounts };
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
  positions: PositionRow[];
  span: { start: number; end: number };
};

/** Lights out: the "SESSION STARTED" message, else the start of the data. */
export function raceStart(race: Pick<RaceInput, "raceControl" | "span">): number {
  const started = race.raceControl.find((message) => message.message === "SESSION STARTED");
  return started ? Date.parse(started.date) : race.span.start;
}

/** A driver's place at `time`, from the position feed (sorted by date). */
export function placeAt(positions: PositionRow[], driver: number, time: number): number | null {
  let place: number | null = null;
  for (const row of positions) {
    if (Date.parse(row.date) > time) break;
    if (row.driver_number === driver) place = row.position;
  }
  return place;
}

/**
 * Every pass of the race, labelled. Without car telemetry (a season digest has none) a car is
 * taken to be retiring from the start of its final lap: places gained from it after that count as
 * from a retirement, not as passes on track. The replay is stricter (it waits until the car has
 * visibly stopped), so a genuine pass of a car on its last lap before it broke down counts here as
 * a retirement.
 */
export function racePasses(race: RaceInput): Pass[] {
  const finalLaps = retirements(race.results, race.laps);
  return passes(race.positions, race.pits, raceStart(race)).map((pass) => {
    const from = finalLaps.get(pass.of);
    return pass.kind === "track" && from !== undefined && pass.t >= from ? { ...pass, kind: "retirement" } : pass;
  });
}

const countKinds = (list: Pass[]): PassCounts => ({
  track: list.filter((pass) => pass.kind === "track").length,
  pit: list.filter((pass) => pass.kind === "pit").length,
  retirement: list.filter((pass) => pass.kind === "retirement").length,
});

const statusOf = (result: SessionResult): RaceDigest["drivers"][number]["status"] =>
  result.dsq ? "disqualified" : result.dns ? "did not start" : result.dnf || placeOf(result.position) === null ? "retired" : "finished";

export function raceDigest(race: RaceInput): RaceDigest {
  const byNumber = new Map(race.drivers.map((driver) => [driver.driver_number, driver]));
  const neutral = neutralisedPeriods(race.raceControl);
  const start = raceStart(race);
  const allPasses = racePasses(race);
  // The end of each driver's own lap 1: the start of their lap 2.
  const lapTwoStart = new Map(race.laps.filter((lap) => lap.lap_number === 2 && lap.date_start).map((lap) => [lap.driver_number, Date.parse(lap.date_start!)]));
  return {
    version: 3,
    sessionKey: race.session.session_key,
    meetingKey: race.session.meeting_key,
    date: race.session.date_start,
    drivers: race.results
      .filter((result) => byNumber.get(result.driver_number)?.team_name)
      .map((result) => {
        const driver = byNumber.get(result.driver_number)!;
        const status = statusOf(result);
        const pace = driverPace(race.laps, race.stints ? alignStints(race.stints, race.laps) : null, race.raceControl, race.pits, neutral, result.driver_number, race.span.end);
        const clean = Object.fromEntries(pace.laps.filter((lap) => lap.status === "clean" && !lap.deleted).map((lap) => [lap.lap, { time: lap.time, compound: lap.compound }]));
        return {
          number: result.driver_number,
          code: driver.name_acronym,
          name: driver.first_name && driver.last_name ? `${driver.first_name} ${driver.last_name}` : driver.full_name || driver.name_acronym,
          team: driver.team_name!,
          colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
          position: status === "finished" ? placeOf(result.position) : null,
          status,
          laps: result.number_of_laps,
          clean,
          grid: placeAt(race.positions, result.driver_number, start),
          lapOne: lapTwoStart.has(result.driver_number) ? placeAt(race.positions, result.driver_number, lapTwoStart.get(result.driver_number)!) : null,
          passes: {
            made: countKinds(allPasses.filter((pass) => pass.by === result.driver_number)),
            lost: countKinds(allPasses.filter((pass) => pass.of === result.driver_number)),
          },
        };
      }),
  };
}
