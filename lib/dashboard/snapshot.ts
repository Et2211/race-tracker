import { flagStateAt, logTone, STALE_AFTER_MS, type FlagGroup } from "@/lib/flags/state";
import { isRetiredAt, retirements } from "@/lib/incident/retired";
import { incidentsNear, namedIncidents, type NamedIncident } from "@/lib/incident/messages";
import { DETECTOR, findStoppedCars, type IncidentInference, type StoppedCar } from "@/lib/incident/stopped";
import { flaggedStretch, splitByStretch } from "@/lib/incident/stretch";
import type { Driver, Lap, RaceControl } from "@/lib/openf1/types";
import type { TelemetryIndex } from "@/lib/session/telemetry";
import type { SessionMeta } from "@/lib/session/types";
import { formatClock } from "@/lib/timing/format";
import { countUpTo } from "@/lib/timing/time-index";
import { buildQualifying, knockedOut } from "@/lib/timing/qualifying";
import { buildRaceTable, classificationDifferences, gapTrend, leaderLap } from "@/lib/timing/race";
import { placeMarshalSector } from "@/lib/track/markers";
import type { Outline } from "@/lib/track/geometry";
import { fitOutline, mapPointAt, MAP_HEIGHT, MAP_WIDTH, stretchPath, type MapTransform } from "@/lib/track/map";
import type { DriverInfo, FlagView, LogEntry, QualifyingView, RedFlagView, Snapshot, StoppedCarView, TrackMapModel } from "./model";
import { startPhase } from "./race-start";

export function driverInfo(drivers: Driver[]): Record<number, DriverInfo> {
  return Object.fromEntries(
    drivers.map((driver) => [
      driver.driver_number,
      {
        number: driver.driver_number,
        code: driver.name_acronym,
        name: driver.last_name ?? driver.full_name,
        team: driver.team_name ?? "",
        // A missing colour is shown as neutral grey rather than guessed.
        colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
      },
    ]),
  );
}

export type StaticView = { drivers: Record<number, DriverInfo>; map: TrackMapModel | null; transform: MapTransform | null; totalLaps: number | null };

/** The parts of the view that do not change with time. Only these fields are read, so callers can memo on them. */
export function buildStatic(meta: Pick<SessionMeta, "drivers" | "kind" | "laps" | "outline" | "rotation"> & { plannedLaps?: number | null }): StaticView {
  const drivers = driverInfo(meta.drivers);
  // A stored race ends where its laps do; a live one has no total of its own, only the one planned from the last race here.
  const totalLaps = meta.kind === "race" ? (meta.laps.length ? Math.max(...meta.laps.map((lap) => lap.lap_number)) : (meta.plannedLaps ?? null)) : null;
  const outline = meta.outline;
  if (!outline) return { drivers, map: null, transform: null, totalLaps };
  const transform = fitOutline(outline, meta.rotation);
  const bounds = [0, outline.s1, outline.s2, outline.length];
  const sectorPaths = [0, 1, 2].map((index) => stretchPath(outline, transform, bounds[index], bounds[index + 1])) as TrackMapModel["sectorPaths"];
  const ticks = [0, outline.s1, outline.s2].map((arc, index) => {
    const point = mapPointAt(outline, transform, arc);
    return { x1: point.x - point.nx * 12, y1: point.y - point.ny * 12, x2: point.x + point.nx * 12, y2: point.y + point.ny * 12, start: index === 0 };
  });
  const labels: TrackMapModel["labels"] = [0, 1, 2].map((index) => {
    const point = mapPointAt(outline, transform, (bounds[index] + bounds[index + 1]) / 2);
    return { x: point.x + point.nx * 26, y: point.y + point.ny * 26 + 6, text: `S${index + 1}`, sector: (index + 1) as 1 | 2 | 3 };
  });
  const start = mapPointAt(outline, transform, 0);
  labels.push({ x: start.x + start.nx * 30, y: start.y + start.ny * 30 + 4, text: "START / FINISH", sector: 0 });
  return { drivers, map: { width: MAP_WIDTH, height: MAP_HEIGHT, sectorPaths, ticks, labels }, transform, totalLaps };
}

const lapEnd = (lap: Lap) => (lap.date_start && lap.lap_duration !== null ? Date.parse(lap.date_start) + lap.lap_duration * 1000 : Infinity);

function runningStart(meta: SessionMeta): number {
  const started = meta.raceControl.find((message) => message.message === "SESSION STARTED");
  if (started) return Date.parse(started.date);
  // Live, until race control says so or the first lap begins, it hasn't started (the span's start is a guess).
  if (meta.source === "live") {
    const firstLap = meta.laps.find((row) => row.lap_number === 1 && row.date_start);
    return firstLap ? Date.parse(firstLap.date_start!) : Infinity;
  }
  return meta.span.start;
}

/**
 * The cars a flag's search found, for the flag card and the map: where and when each stopped, in
 * order (the first is "first"), then cars that may have touched one of them. `away` marks a car that
 * stopped outside the flagged stretch.
 */
function stoppedCarViews(inference: IncidentInference, outline: Outline, transform: MapTransform, namedDriver: (driver: number) => NamedIncident | undefined, away: (car: StoppedCar) => boolean = () => false): StoppedCarView[] {
  const views: StoppedCarView[] = inference.cars.map((car, index) => {
    const before = Math.round(car.secondsBeforeFlag);
    const timing = before > 0 ? `${before} s before the flag` : before < 0 ? `${-before} s after the flag` : "as the flag was shown";
    const at = mapPointAt(outline, transform, car.arc);
    const message = namedDriver(car.driver);
    return {
      driver: car.driver,
      role: away(car) ? "elsewhere" : index === 0 ? "first" : "stopped",
      x: at.x,
      y: at.y,
      evidence: [
        `Below ${DETECTOR.stopSpeed} km/h from ${formatClock(car.stoppedAt)}, ${timing}`,
        car.resumedAt === null
          ? `Still stopped after ${Math.round(car.stationaryFor)} s, ${Math.round(car.arc / 10)} m into the lap`
          : `Moving again at ${formatClock(car.resumedAt)} after ${Math.round(car.stationaryFor)} s, ${Math.round(car.arc / 10)} m into the lap`,
        ...(message ? [`Race control: ${message.message}`] : []),
      ],
    };
  });
  for (const contact of inference.contacts) {
    views.push({
      driver: contact.driver,
      role: "contact",
      x: null,
      y: null,
      evidence: [
        `Within ${Math.round(contact.distance / 10)} m of #${contact.withDriver} at ${formatClock(contact.at)}`,
        `Speed fell ${Math.round(contact.speedDrop)} km/h in under a second${contact.resumedAt ? `, back up to speed at ${formatClock(contact.resumedAt)}` : ""}`,
      ],
    });
  }
  return views;
}

/** When the stoppage in force at `time` began: its first red flag (or abort) since the session last started, or null. */
function stoppageStart(raceControl: RaceControl[], time: number): number | null {
  let start: number | null = null;
  for (const row of raceControl) {
    const at = Date.parse(row.date);
    if (at > time) break;
    if (row.message === "SESSION STARTED") start = null;
    else if (start === null && (row.flag === "RED" || row.message === "SESSION ABORTED")) start = at;
  }
  return start;
}

/**
 * A red flag's likely cause: cars that stopped on the racing line in its run-up. The search runs
 * as for a yellow, from the moment the flag came out, looking back to the start of any yellow it
 * replaced (a car often stops, a yellow goes out, then the red). After the flag every car slows
 * and heads for the pit lane, so only stops from before it (and a few seconds after) count.
 */
function redFlagView(meta: SessionMeta, view: StaticView, telemetry: TelemetryIndex, time: number, incidents: NamedIncident[]): RedFlagView | null {
  const redAt = stoppageStart(meta.raceControl, time);
  if (redAt === null) return null;
  const replaced = flagStateAt(meta.raceControl, redAt - 1).groups.map((group) => group.since);
  const incidentStart = Math.min(redAt, ...replaced);
  const base = { raisedAt: formatClock(redAt) };
  const outline = meta.outline;
  const range = telemetry.ranges().find(([from, to]) => redAt >= from && redAt < to);
  if (!outline || !view.transform || !range) {
    return { ...base, stopped: [], confidence: "none", inferred: false, confidenceNote: outline ? "Car data around the red flag is not loaded yet." : "There is no track outline for this session, so stopped cars cannot be looked for." };
  }
  if (!telemetry.hasPositionsNear(redAt)) {
    return { ...base, stopped: [], confidence: "none", inferred: false, confidenceNote: "OpenF1 has no car positions around the red flag, so stopped cars cannot be looked for." };
  }
  const inference = findStoppedCars({
    flagAt: redAt,
    now: time,
    notBefore: Math.max(runningStart(meta) + 20_000, range[0]),
    outline,
    cars: telemetry.cars,
    traces: telemetry.traces,
    pits: meta.pits,
    params: { ...DETECTOR, lookBackMs: redAt - incidentStart + DETECTOR.lookBackMs },
  });
  const named = incidentsNear(incidents.filter((incident) => incident.postedAt <= time), incidentStart);
  const namedDriver = (driver: number) => named.find((incident) => incident.drivers.includes(driver));
  const stopped = stoppedCarViews(inference, outline, view.transform, namedDriver);
  const confirmed = inference.cars.some((car) => namedDriver(car.driver));
  const count = inference.cars.length;
  return {
    ...base,
    stopped,
    confidence: confirmed ? "high" : count ? "medium" : "none",
    inferred: true,
    confidenceNote:
      count === 0
        ? "No car stopped on the racing line just before the red flag. It may be for a crash off the racing line, debris, barrier repairs or the weather."
        : confirmed
          ? "A car that stopped just before the red flag was named by race control in an incident at the same time."
          : `${count === 1 ? "One car" : `${count} cars`} stopped on the racing line just before the red flag.${inference.contacts.length ? " Contact is inferred from proximity and speed." : ""}`,
  };
}

function flagView(meta: SessionMeta, view: StaticView, telemetry: TelemetryIndex, group: FlagGroup, now: number, incidents: NamedIncident[]): FlagView {
  const outline = meta.outline;
  const transform = view.transform;
  let placement: FlagView["placement"] = { known: false, reason: "There is no track outline for this session." };
  if (outline && transform) {
    const sectorPlacement = placeMarshalSector(meta.marshal, outline, group.sector);
    if (sectorPlacement.kind === "stretch") {
      const mid = sectorPlacement.from <= sectorPlacement.to ? (sectorPlacement.from + sectorPlacement.to) / 2 : ((sectorPlacement.from + sectorPlacement.to + outline.length) / 2) % outline.length;
      const flag = mapPointAt(outline, transform, mid);
      placement = { known: true, path: stretchPath(outline, transform, sectorPlacement.from, sectorPlacement.to), flagX: flag.x + flag.nx * 34, flagY: flag.y + flag.ny * 34, basis: sectorPlacement.basis };
    } else {
      placement = { known: false, reason: sectorPlacement.reason };
    }
  }

  const staleMs = now - group.since;
  const base = {
    flag: group.flag,
    sector: group.sector,
    alsoSectors: group.sectors.filter((sector) => sector !== group.sector),
    raisedAt: formatClock(group.since),
    // Flags before lights out are stamped lap 1 by OpenF1; they are not part of lap 1.
    lap: meta.kind === "race" && group.since >= runningStart(meta) ? group.lap : null,
    staleMinutes: staleMs >= STALE_AFTER_MS ? Math.floor(staleMs / 60_000) : null,
    placement,
  };

  // The detector looks back a minute; if less than that is loaded, use what there is and say so.
  const range = telemetry.ranges().find(([from, to]) => group.since >= from && group.since < to);
  const wantFrom = Math.max(group.since - 60_000, meta.span.start);
  const lookBackNote = range && range[0] > wantFrom ? ` Car data starts ${Math.round((group.since - range[0]) / 1000)} s before the flag, so earlier stops are not checked.` : "";
  if (!outline || !range) {
    return { ...base, stopped: [], confidence: "none", inferred: false, confidenceNote: outline ? "Car data around this flag is not loaded yet." : "There is no track outline for this session, so stopped cars cannot be looked for." };
  }
  const state = flagStateAt(meta.raceControl, group.since);
  const chequered = meta.raceControl.find((message) => message.flag === "CHEQUERED" && meta.kind === "race");
  if (state.red || (chequered && group.since > Date.parse(chequered.date))) {
    return {
      ...base,
      stopped: [],
      confidence: "none",
      inferred: false,
      confidenceNote: state.red ? "The session is stopped; every car stops in the pit lane, so stopped cars are not looked for." : "The race has finished; cars stop after the flag, so stopped cars are not looked for.",
    };
  }
  if (!telemetry.hasPositionsNear(group.since)) {
    return { ...base, stopped: [], confidence: "none", inferred: false, confidenceNote: "OpenF1 has no car positions around this flag, so stopped cars cannot be looked for." };
  }

  const inference = findStoppedCars({
    flagAt: group.since,
    now,
    notBefore: Math.max(runningStart(meta) + 20_000, range[0]),
    outline,
    cars: telemetry.cars,
    traces: telemetry.traces,
    pits: meta.pits,
  });
  // Race control usually names the cars a few minutes later; only messages posted by `now` count.
  const named = incidentsNear(incidents.filter((incident) => incident.postedAt <= now), group.since);
  const namedDriver = (driver: number) => named.find((incident) => incident.drivers.includes(driver));
  // With known sector limits, a car that stopped elsewhere on the lap is listed apart and does not
  // count towards the confidence.
  const span = flaggedStretch(meta, group.sector, group.sectors);
  const { here, elsewhere } = splitByStretch(meta, span, inference.cars);
  const inside = (arc: number) => here.some((stoppedCar) => stoppedCar.arc === arc);
  const stopped = stoppedCarViews({ ...inference, cars: [...here, ...elsewhere] }, outline, transform!, namedDriver, (car) => !inside(car.arc));
  for (const incident of named) {
    for (const driver of incident.drivers) {
      if (stopped.some((car) => car.driver === driver)) continue;
      stopped.push({ driver: driver, role: "named", x: null, y: null, evidence: [`Race control: ${incident.message}`, "Not seen stopping on the racing line"] });
    }
  }
  const confirmed = here.some((stoppedCar) => namedDriver(stoppedCar.driver));
  const confidence = confirmed ? "high" : here.length ? "medium" : "none";
  return {
    ...base,
    stopped,
    confidence,
    inferred: true,
    confidenceNote:
      (here.length === 0
        ? elsewhere.length
          ? "No car stopped in the flagged stretch; the cars listed stopped elsewhere on the lap around the same time."
          : named.length
          ? "No car stopped on the racing line before the flag; race control has named cars in an incident at that time."
          : "No car stopped on the racing line in the minute before the flag. It may be debris, marshals on track or a car off the racing line."
        : confirmed
          ? "A car that stopped around the flag was named by race control in an incident at the same time."
          : `${here.length === 1 ? "One car" : `${here.length} cars`} stopped on the racing line ${span ? "in the flagged stretch " : ""}around the flag.${inference.contacts.length ? " Contact is inferred from proximity and speed." : ""}`) + lookBackNote,
  };
}

function qualifyingView(meta: SessionMeta, time: number): QualifyingView | null {
  if (meta.kind === "qualifying" || meta.kind === "practice") {
    const laps = meta.laps.filter((lap) => lapEnd(lap) <= time);
    const rc = meta.raceControl.filter((message) => Date.parse(message.date) <= time);
    // Practice: one table of best laps over the whole session.
    const { phases, ideal } = buildQualifying(laps, rc, meta.kind === "practice" ? { singlePhaseFrom: runningStart(meta) } : { entrants: meta.drivers.length, time });
    return { sessionName: meta.session.session_name, phases, ideal, current: phases.at(-1)?.phase ?? null, final: false };
  }
  if (meta.qualifying) {
    // The qualifying that set a race's grid is over: work it out once.
    const timing = meta.qualifying;
    return once(qualifyingCache, timing, () => {
      const { phases, ideal } = buildQualifying(timing.laps, timing.raceControl);
      return { sessionName: timing.sessionName, phases, ideal, current: null, final: true };
    });
  }
  return null;
}

/** A stable key for a race-control row; the feed occasionally repeats a message at the same moment. */
const logIds = new WeakMap<RaceControl, string>();
let nextLogId = 0;
function logId(row: RaceControl): string {
  let id = logIds.get(row);
  if (!id) {
    id = `rc${nextLogId++}`;
    logIds.set(row, id);
  }
  return id;
}

/** Work that depends only on one array or object of the session, done once per instance of it. */
function once<K extends object, V>(cache: WeakMap<K, V>, key: K, make: () => V): V {
  let cached = cache.get(key);
  if (cached === undefined) {
    cached = make();
    cache.set(key, cached);
  }
  return cached;
}
const retirementCache = new WeakMap<object, Map<number, number>>();
const incidentCache = new WeakMap<object, NamedIncident[]>();
const qualifyingCache = new WeakMap<object, QualifyingView>();
const NO_RETIREMENTS = new Map<number, number>();

/** Race-control rows as log entries (blue flags left out), built once per session and cut at t. */
const logCache = new WeakMap<object, { times: Float64Array; entries: LogEntry[] }>();
function logUpTo(meta: SessionMeta, isRace: boolean, start: number, time: number): LogEntry[] {
  const all = once(logCache, meta.raceControl, () => {
    const rows = meta.raceControl.filter((row) => row.flag !== "BLUE");
    const times = Float64Array.from(rows, (message) => Date.parse(message.date));
    const entries = rows.map((row, index): LogEntry => ({
      id: logId(row),
      lap: isRace && times[index] >= start ? row.lap_number : null,
      pre: isRace && times[index] < start,
      time: formatClock(times[index]),
      iso: new Date(times[index]).toISOString(),
      text: row.message,
      tone: logTone(row),
    }));
    return { times, entries };
  });
  return all.entries.slice(0, countUpTo(all.times, time)).reverse();
}

export function buildSnapshot(meta: SessionMeta, view: StaticView, telemetry: TelemetryIndex, time: number): Snapshot {
  const state = flagStateAt(meta.raceControl, time);
  const incidents = once(incidentCache, meta.raceControl, () => namedIncidents(meta.raceControl, meta.meeting.gmt_offset ?? meta.session.gmt_offset ?? "00:00:00"));
  const lap = leaderLap(meta.laps, time);
  const isRace = meta.kind === "race";
  const finish = meta.raceControl.find((message) => message.flag === "CHEQUERED");
  const finished = isRace && finish !== undefined && time >= Date.parse(finish.date);
  // Gaps go stale after 15 s while racing; after the flag the last gaps are the final ones.
  const race = isRace ? buildRaceTable(meta.laps, meta.positions, meta.intervals, time, finished ? Infinity : undefined) : null;

  // Cars that retired from a race leave the map once they have stopped for good (the dashboard
  // draws the cars itself, every frame, leaving these out).
  const finalLaps = isRace ? once(retirementCache, meta.results, () => retirements(meta.results, meta.laps)) : NO_RETIREMENTS;
  const retired: number[] = [];
  for (const [driver, finalLap] of finalLaps) {
    const trace = telemetry.traces.get(driver);
    if (finalLap === -Infinity || (trace && isRetiredAt(trace, finalLap, time))) retired.push(driver);
  }

  let trend: Snapshot["trend"] = null;
  if (race) {
    const fromLap = Math.max(1, lap - 10);
    const toLap = Math.max(fromLap, lap - 1);
    const chase = race.filter((raceRow) => raceRow.position >= 2 && raceRow.position <= 4).map((raceRow) => raceRow.driver);
    trend = { fromLap, toLap, series: gapTrend(meta.laps, chase, fromLap, toLap) };
  }

  const start = runningStart(meta);
  const qualifying = qualifyingView(meta, time);
  // Qualifying: cars knocked out in an earlier phase leave the map (they are back in the garage).
  const knocked =
    meta.kind === "qualifying" && qualifying
      ? knockedOut(
          qualifying.phases,
          meta.drivers.map((driver) => driver.driver_number),
          meta.laps.filter((lap) => lap.date_start !== null && Date.parse(lap.date_start) <= time),
          meta.raceControl.filter((message) => Date.parse(message.date) <= time),
        )
      : [];
  return {
    t: time,
    time: formatClock(time),
    lap,
    beforeStart: isRace && time < start,
    start: isRace ? startPhase({ raceControl: meta.raceControl, scheduled: Date.parse(meta.session.date_start), lightsOut: start, time, gmtOffset: meta.meeting.gmt_offset ?? meta.session.gmt_offset }) : null,
    totalLaps: view.totalLaps,
    flags: [...state.groups].sort((first, second) => second.since - first.since).map((flagGroup) => flagView(meta, view, telemetry, flagGroup, time, incidents)),
    safetyCar: state.safetyCar ? { kind: state.safetyCar.kind, ending: state.safetyCar.ending } : null,
    red: state.red,
    redFlag: state.red ? redFlagView(meta, view, telemetry, time, incidents) : null,
    retired,
    knockedOut: knocked,
    telemetryLoaded: telemetry.covers(time),
    positionsAvailable: telemetry.covers(time) && telemetry.hasPositionsNear(time),
    race,
    hasGaps: race?.some((raceRow) => raceRow.gap !== null) ?? false,
    classification: finished && race && meta.results.length ? classificationDifferences(race, meta.results) : null,
    leader: race?.[0]?.driver ?? null,
    trend,
    qualifying,
    // Every message so far, newest first; the panel scrolls.
    log: logUpTo(meta, isRace, start, time),
  };
}
