import "server-only";
import { currentYear, now as clockNow } from "@/lib/clock";
import { cacheLife } from "next/cache";
import { cachedStandings, standingsAfter, type Standings } from "@/lib/session/championship";
import type { Catalog, CatalogMeeting, CatalogSession } from "@/lib/session/catalog";
import { fixtureMeta, fixtureSessions } from "@/lib/session/fixtures";
import { circuitKeyPath, multiviewerCircuit, multiviewerUrl, summaryKey } from "@/lib/session/ingest";
import { dataMode, getCatalog } from "@/lib/session/source";
import { circuitShape, circuitShapeFromMultiViewer, summarize, type CircuitShape, type SessionSummary } from "@/lib/session/summary";
import { sessionIndex, type StorageUsage } from "@/lib/storage/session-index";
import { readJson, writeJson } from "@/lib/storage/store";
import { standingsFinal } from "./champion";
import { pickNext, withTesting } from "./next";

export type HomeMeeting = CatalogMeeting & {
  /** Round number among the rounds that were not cancelled. */
  round: number | null;
  shape: CircuitShape | null;
  winner: { code: string; name: string; number: number; colour: string } | null;
  /** Pre-season testing: counted down to on the homepage, but not a round and never watched live. */
  testing?: true;
};

export type StandingDriver = { position: number; driver: number; code: string; name: string; fullName: string; team: string; colour: string; points: number };
export type StandingTeam = { position: number; team: string; colour: string; points: number };

export type Progression = {
  /** One column per round with a race result. */
  rounds: { round: number; label: string }[];
  series: { driver: number; code: string; name: string; colour: string; dashed: boolean; points: (number | null)[] }[];
  /** Rounds whose standings are not cached yet. */
  missing: number;
};

export type HomeData = {
  year: number;
  /** When this was worked out (cached for a few minutes), for "live now" marks. */
  now: number;
  source: "openf1" | "fixtures";
  meetings: HomeMeeting[];
  /** Pre-season testing, apart from the rounds. */
  testing: HomeMeeting[];
  next: { meeting: HomeMeeting; session: CatalogSession } | null;
  latest: { meeting: HomeMeeting; summary: SessionSummary } | null;
  standings: { after: string; drivers: StandingDriver[]; teams: StandingTeam[] } | null;
  /** The standings are after the season's last race, so their leader is the champion. */
  standingsFinal: boolean;
  progression: Progression | null;
  storage: StorageUsage | null;
};

async function summaryFor(sessionKey: number): Promise<SessionSummary | null> {
  if (dataMode() === "fixtures") {
    const meta = await fixtureMeta(sessionKey, { multiviewer: null, learned: null });
    return meta ? summarize(meta) : null;
  }
  return readJson<SessionSummary>(summaryKey(sessionKey));
}

async function shapeFor(circuitKey: number, circuit?: { name: string; year: number }): Promise<CircuitShape | null> {
  if (dataMode() === "fixtures") {
    for (const session of await fixtureSessions()) {
      if (session.circuit_key !== circuitKey) continue;
      const meta = await fixtureMeta(session.session_key, { multiviewer: null, learned: null });
      const shape = meta ? circuitShape(meta) : null;
      if (shape) return shape;
    }
    return null;
  }
  const stored = await readJson<CircuitShape>(circuitKeyPath(circuitKey));
  if (stored || !circuit) return stored;
  // A circuit new to the calendar has no stored session to draw it from: MultiViewer's file has its outline.
  const file = await multiviewerCircuit({ circuit_key: circuitKey, circuit_info_url: multiviewerUrl(circuitKey, circuit.year), year: circuit.year }).catch(() => null);
  return circuitShapeFromMultiViewer({ circuitKey, name: circuit.name, year: circuit.year }, file);
}

const isRaceType = (session: CatalogSession) => session.type === "Race"; // races and sprints score points

/**
 * The parts of a season's homepage that are expensive to work out (an outline per circuit, a
 * summary per race, the standings and their history): built rarely and stored as one file, so a
 * homepage render reads that file instead of dozens. Times and download status are added per request.
 */
type SeasonSnapshot = {
  version: 1;
  year: number;
  builtAt: string;
  meetings: HomeMeeting[];
  latest: HomeData["latest"];
  standings: HomeData["standings"];
  progression: Progression | null;
  /** What it was built from, to tell when it is out of date. */
  basis: { races: number[]; lastScored: number | null };
};

// v2: meetings list practice sessions (live only).
const snapshotKey = (year: number) => `home/v2/${year}.json`;
const STALE_MS = 6 * 60 * 60_000;

async function buildSeason(catalog: Catalog): Promise<SeasonSnapshot> {
  let round = 0;
  const shapes = new Map<number, Promise<CircuitShape | null>>();
  const summaries = new Map<number, Promise<SessionSummary | null>>();
  const summary = (key: number) => {
    if (!summaries.has(key)) summaries.set(key, summaryFor(key));
    return summaries.get(key)!;
  };
  const meetings: HomeMeeting[] = await Promise.all(
    catalog.meetings.map(async (meeting) => {
      if (!shapes.has(meeting.circuitKey)) shapes.set(meeting.circuitKey, shapeFor(meeting.circuitKey, { name: meeting.circuit, year: catalog.year }));
      const race = meeting.sessions.find((session) => session.name === "Race" && session.downloaded);
      const raceSummary = race ? await summary(race.sessionKey) : null;
      const winnerNo = raceSummary?.classification[0]?.driver;
      const winner = raceSummary?.drivers.find((driver) => driver.number === winnerNo);
      return { ...meeting, round: null, shape: await shapes.get(meeting.circuitKey)!, winner: winner ? { code: winner.code, name: winner.name, number: winner.number, colour: winner.colour } : null };
    }),
  );
  for (const meeting of meetings) if (!meeting.cancelled) meeting.round = ++round;

  // The latest race (not sprint) that is downloaded, for the recap.
  let latest: HomeData["latest"] = null;
  for (const meeting of [...meetings].reverse()) {
    const race = meeting.sessions.find((session) => session.name === "Race" && session.downloaded);
    const raceSummary = race ? await summary(race.sessionKey) : null;
    if (raceSummary) {
      latest = { meeting: meeting, summary: raceSummary };
      break;
    }
  }

  let standings: HomeData["standings"] = null;
  let progression: Progression | null = null;
  // Standings after each round's last points-scoring session (the race, or a sprint before it).
  const scored = meetings
    .filter((meeting) => !meeting.cancelled)
    .map((meeting) => ({ meeting: meeting, session: [...meeting.sessions].reverse().find((session) => isRaceType(session) && session.available) }))
    .filter((entry): entry is { meeting: HomeMeeting; session: CatalogSession } => Boolean(entry.session));
  if (catalog.source === "openf1" && scored.length) {
    // The newest round with a table: fetched if need be, else the newest cached one.
    let current: Standings | null = null;
    let lastIndex = scored.length - 1;
    const last = scored[lastIndex];
    current = await standingsAfter(last.session.sessionKey, last.session.dateEnd).catch(() => null);
    while (!current && lastIndex > 0) current = await cachedStandings(scored[--lastIndex].session.sessionKey);
    if (current) {
      const upTo = scored[lastIndex];
      // Names and colours as OpenF1 lists them for that session; a stored summary fills any gap.
      const people = new Map<number, { code: string; name: string; fullName: string; team: string; colour: string }>();
      for (const person of current.people ?? []) people.set(person.number, { code: person.code, name: person.lastName, fullName: person.fullName, team: person.team, colour: person.colour });
      for (const entry of [...scored].reverse()) {
        if (current.drivers.every((driver) => people.has(driver.driver))) break;
        const sessionSummary = await summary(entry.session.sessionKey);
        for (const driver of sessionSummary?.drivers ?? []) if (!people.has(driver.number)) people.set(driver.number, { code: driver.code, name: driver.name, fullName: driver.name, team: driver.team, colour: driver.colour });
      }
      const teamColour = new Map<string, string>();
      for (const person of people.values()) if (!teamColour.has(person.team)) teamColour.set(person.team, person.colour);
      standings = {
        after: `${upTo.meeting.name} ${upTo.session.name}`,
        drivers: current.drivers.map((driver) => {
          const person = people.get(driver.driver);
          return { position: driver.position, driver: driver.driver, code: person?.code ?? `#${driver.driver}`, name: person?.name ?? "", fullName: person?.fullName ?? "", team: person?.team ?? "", colour: person?.colour ?? "#9AA3B2", points: driver.points };
        }),
        teams: current.teams.map((team) => ({ position: team.position, team: team.team, colour: teamColour.get(team.team) ?? "#9AA3B2", points: team.points })),
      };
      // Progression of the current top five, from cached standings only (no OpenF1 calls here).
      const rounds = scored.slice(0, lastIndex + 1);
      const perRound = await Promise.all(rounds.map((round) => (round.session.sessionKey === current!.sessionKey ? current : cachedStandings(round.session.sessionKey))));
      const top = standings.drivers.slice(0, 5);
      const seenTeams = new Set<string>();
      progression = {
        rounds: rounds.map((round) => ({ round: round.meeting.round ?? 0, label: round.meeting.circuit })),
        series: top.map((standingDriver) => {
          const dashed = seenTeams.has(standingDriver.team); // a second driver of the same team is drawn dashed
          seenTeams.add(standingDriver.team);
          return { driver: standingDriver.driver, code: standingDriver.code, name: standingDriver.name, colour: standingDriver.colour, dashed, points: perRound.map((standings) => standings?.drivers.find((driver) => driver.driver === standingDriver.driver)?.points ?? null) };
        }),
        missing: perRound.filter((standings) => !standings).length,
      };
    }
  }
  return { version: 1, year: catalog.year, builtAt: new Date().toISOString(), meetings, latest, standings, progression, basis: basisOf(catalog) };
}

/** What a snapshot depends on: the downloaded races (winners, recap) and the newest scoring session (standings). */
function basisOf(catalog: Catalog): SeasonSnapshot["basis"] {
  const races = catalog.meetings.flatMap((meeting) => meeting.sessions.filter((session) => session.name === "Race" && session.downloaded).map((session) => session.sessionKey));
  const scoring = catalog.meetings.flatMap((meeting) => meeting.sessions.filter((session) => isRaceType(session) && session.available).map((session) => session.sessionKey));
  return { races, lastScored: scoring.at(-1) ?? null };
}

/** The stored snapshot, rebuilt first when missing or out of date. */
async function seasonSnapshot(catalog: Catalog): Promise<SeasonSnapshot> {
  if (catalog.source === "fixtures") return buildSeason(catalog);
  const stored = await readJson<SeasonSnapshot>(snapshotKey(catalog.year));
  const basis = basisOf(catalog);
  const current = catalog.year >= currentYear();
  const fresh =
    stored &&
    stored.basis.lastScored === basis.lastScored &&
    basis.races.every((race) => stored.basis.races.includes(race)) &&
    (!current || Date.now() - Date.parse(stored.builtAt) < STALE_MS);
  if (fresh) return stored;
  const built = await buildSeason(catalog);
  await writeJson(snapshotKey(catalog.year), built).catch(() => undefined);
  return built;
}

/** Rebuild a season's snapshot now (after a download, or daily), so the next homepage visitor does not wait. */
export async function refreshSeason(year: number): Promise<void> {
  const catalog = await getCatalog(year);
  await writeJson(snapshotKey(year), await buildSeason(catalog));
}

export async function getHomeData(year: number): Promise<HomeData> {
  "use cache";
  cacheLife("minutes");

  // One query for what is downloaded and how much space it takes.
  const overview = dataMode() === "fixtures" ? null : await sessionIndex().overview();
  const catalog = await getCatalog(year, overview?.complete);
  const season = await seasonSnapshot(catalog);
  // Download status changes all the time: take it from the catalog, not the snapshot.
  const status = new Map(catalog.meetings.flatMap((meeting) => meeting.sessions.map((session) => [session.sessionKey, session] as const)));
  const meetings = season.meetings.map((meeting) => ({ ...meeting, sessions: meeting.sessions.map((session) => status.get(session.sessionKey) ?? session) }));

  const testing: HomeMeeting[] = await Promise.all((catalog.testing ?? []).map(async (meeting) => ({ ...meeting, round: null, shape: await shapeFor(meeting.circuitKey, { name: meeting.circuit, year }), winner: null, testing: true as const })));
  const now = clockNow();
  // Picked as the countdown picks it on the viewer's clock, so the two agree.
  const next = pickNext(withTesting(meetings, testing), now);
  return {
    year,
    now,
    source: catalog.source,
    meetings,
    testing,
    next,
    latest: season.latest,
    standings: season.standings,
    standingsFinal: standingsFinal(meetings, season.standings),
    progression: season.progression,
    storage: overview?.usage ?? null,
  };
}
