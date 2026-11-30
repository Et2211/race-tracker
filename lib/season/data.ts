import { currentYear, now } from "@/lib/clock";
import { driverPace, type DriverPaceSeason } from "./driver-pace";
import { alignStints } from "@/lib/driver/stints";
import "server-only";
import { cacheLife } from "next/cache";
import { FIRST_YEAR, type Catalog } from "@/lib/session/catalog";
import { storedSessionMeta } from "@/lib/session/ingest";
import { dataMode, ensureMeta, getCatalog } from "@/lib/session/source";
import type { SessionMeta } from "@/lib/session/types";
import { readJson, writeJson } from "@/lib/storage/store";
import { carPace, qualifyingDigest, type CarPace, type QualifyingDigest } from "./car-pace";
import { headToHead, type HeadToHead } from "./head-to-head";
import { raceDigest, type RaceDigest } from "./race-digest";
import { racecraft, type Racecraft } from "./racecraft";
import { stewards, stewardsDigest, type Stewards, type StewardsDigest } from "./stewards";
import { qualifyingRace, type QualifyingRace } from "./qualifying-race";
import { pitCrews, pitDigest, type PitCrews, type PitDigest } from "./pit-crews";
import { driverSeasons, type DriverSeason } from "./driver-season";
import { seasonStrategy, strategyDigest, type SeasonStrategy, type StrategyDigest } from "./strategy";
import { tyreWear, type TyreWear } from "./tyre-wear";
import { seasonUndercuts, undercutDigest, type SeasonUndercuts, type UndercutDigest } from "./undercut";
import { raceDetail, type RaceDetail } from "./race-detail";

/**
 * A season's analysis, built from stored sessions only (never downloads, never asks OpenF1), in
 * two layers so it stays cheap as features are added:
 *  - small digests per session, made once from its metadata: qualifying at
 *    `season/digest/v3/<key>.json`, races at `season/race-digest/v3/<key>.json`, and each
 *    session's stewards' record at `season/stewards-digest/v1/<key>.json`, and each race's pit
 *    stops at `season/pit-digest/v1/<key>.json` and tyre strategies at `season/strategy-digest/v5/<key>.json`, undercuts at `season/undercut-digest/v1/<key>.json`;
 *  - the season (`season/v20/<year>.json`), rebuilt from digests when a new session is stored, and
 *    for the current season at most every few hours.
 * Earlier versions' files are left as they were.
 */
export type SeasonData = {
  version: 20;
  year: number;
  builtAt: string;
  pace: CarPace;
  /** Each driver's qualifying gap to the fastest car, round by round. */
  driverPace: DriverPaceSeason;
  headToHead: HeadToHead;
  racecraft: Racecraft;
  stewards: Stewards;
  qualifyingRace: QualifyingRace;
  pitCrews: PitCrews;
  /** Each driver's season, round by round, for their own page. */
  drivers: DriverSeason[];
  /** Each race's tyre strategies. */
  strategy: SeasonStrategy;
  /** How fast lap times rose through stints, by compound, race and team. */
  wear: TyreWear;
  /** Undercuts and overcuts between close cars, by race and by team. */
  undercuts: SeasonUndercuts;
  /** Qualifying and race sessions it was built from, to tell when it is out of date. */
  basis: number[];
};

export const seasonYears = () => {
  const latest = currentYear();
  return Array.from({ length: latest - FIRST_YEAR + 1 }, (_, index) => latest - index);
};

const digestKey = (sessionKey: number) => `season/digest/v3/${sessionKey}.json`;
/** Race digests live apart from v1's, which shared the qualifying path. v3 adds drivers' names (some v2 files were written without). */
const raceDigestKey = (sessionKey: number) => `season/race-digest/v3/${sessionKey}.json`;
const stewardsDigestKey = (sessionKey: number) => `season/stewards-digest/v1/${sessionKey}.json`;
const pitDigestKey = (sessionKey: number) => `season/pit-digest/v1/${sessionKey}.json`;
const strategyDigestKey = (sessionKey: number) => `season/strategy-digest/v5/${sessionKey}.json`;
const undercutDigestKey = (sessionKey: number) => `season/undercut-digest/v1/${sessionKey}.json`;
const seasonKey = (year: number) => `season/v20/${year}.json`;
const STALE_MS = 6 * 60 * 60_000;

/** The session's stored metadata; in fixture mode the recorded one. Null if it isn't stored. */
async function storedMetaOf(sessionKey: number): Promise<SessionMeta | null> {
  if (dataMode() === "fixtures") return ensureMeta(sessionKey).catch(() => null);
  return storedSessionMeta(sessionKey);
}

/** A session's digest: read if stored, else made from its stored metadata (and stored, outside fixture mode). */
async function digestOf<T extends { version: number }>(key: string, sessionKey: number, version: number, make: (meta: SessionMeta) => T): Promise<T | null> {
  const fixtures = dataMode() === "fixtures";
  const cached = fixtures ? null : await readJson<T>(key);
  if (cached?.version === version) return cached;
  const meta = await storedMetaOf(sessionKey);
  if (!meta) return null;
  const digest = make(meta);
  if (!fixtures) await writeJson(key, digest).catch(() => undefined);
  return digest;
}

const qualifyingDigestFor = (sessionKey: number) => digestOf<QualifyingDigest>(digestKey(sessionKey), sessionKey, 3, (meta) => qualifyingDigest(meta.session, meta.drivers, meta.results));
const raceDigestFor = (sessionKey: number) => digestOf<RaceDigest>(raceDigestKey(sessionKey), sessionKey, 3, (meta) => raceDigest(meta));
const strategyDigestFor = (sessionKey: number) => digestOf<StrategyDigest>(strategyDigestKey(sessionKey), sessionKey, 5, (meta) => strategyDigest(meta.session, meta.drivers, meta.results, alignStints(meta.stints ?? [], meta.laps), meta.pits, meta.raceControl));
const undercutDigestFor = (sessionKey: number) =>
  digestOf<UndercutDigest>(undercutDigestKey(sessionKey), sessionKey, 1, (meta) => undercutDigest(meta.session, meta.drivers, meta.laps, meta.pits, meta.raceControl));
const pitDigestFor = (sessionKey: number) => digestOf<PitDigest>(pitDigestKey(sessionKey), sessionKey, 1, (meta) => pitDigest(meta.session, meta.drivers, meta.pits));
const stewardsDigestFor = (kind: StewardsDigest["kind"]) => (sessionKey: number) =>
  digestOf<StewardsDigest>(stewardsDigestKey(sessionKey), sessionKey, 1, (meta) => stewardsDigest(meta.session, kind, meta.drivers, meta.results, meta.raceControl));

/**
 * The season's rounds so far (numbered as the calendar numbers them, cancelled ones left out),
 * each with its main qualifying and race if stored. Sprint sessions are a different format and left out.
 */
function roundsOf(catalog: Catalog) {
  let round = 0;
  return catalog.meetings
    .filter((meeting) => !meeting.cancelled)
    .map((meeting) => ({
      round: ++round,
      label: meeting.circuit,
      started: Date.parse(meeting.dateStart) < now(),
      qualifying: meeting.sessions.find((session) => session.name === "Qualifying" && session.downloaded) ?? null,
      race: meeting.sessions.find((session) => session.name === "Race" && session.downloaded) ?? null,
    }))
    .filter((round) => round.started);
}

async function buildSeason(catalog: Catalog): Promise<SeasonData> {
  return seasonFrom(catalog, qualifyingDigestFor, raceDigestFor, stewardsDigestFor, pitDigestFor, strategyDigestFor, undercutDigestFor);
}

/** The sessions a season is built from. */
const basisOf = (catalog: Catalog) => roundsOf(catalog).flatMap((round) => [round.qualifying?.sessionKey, round.race?.sessionKey].filter((key): key is number => key !== undefined));

/** The season from its calendar and a way to get each session's digest (exported for checks that must not write). */
export async function seasonFrom(
  catalog: Catalog,
  qualifyingOf: (sessionKey: number) => Promise<QualifyingDigest | null>,
  raceOf: (sessionKey: number) => Promise<RaceDigest | null>,
  stewardsOf: (kind: StewardsDigest["kind"]) => (sessionKey: number) => Promise<StewardsDigest | null>,
  pitsOf: (sessionKey: number) => Promise<PitDigest | null>,
  strategyOf: (sessionKey: number) => Promise<StrategyDigest | null>,
  undercutsOf: (sessionKey: number) => Promise<UndercutDigest | null>,
): Promise<SeasonData> {
  const rounds = roundsOf(catalog);
  const [qualifying, races, qualifyingStewards, raceStewards, pits, strategies, undercuts] = await Promise.all([
    Promise.all(rounds.map((round) => (round.qualifying ? qualifyingOf(round.qualifying.sessionKey) : null))),
    Promise.all(rounds.map((round) => (round.race ? raceOf(round.race.sessionKey) : null))),
    Promise.all(rounds.map((round) => (round.qualifying ? stewardsOf("qualifying")(round.qualifying.sessionKey) : null))),
    Promise.all(rounds.map((round) => (round.race ? stewardsOf("race")(round.race.sessionKey) : null))),
    Promise.all(rounds.map((round) => (round.race ? pitsOf(round.race.sessionKey) : null))),
    Promise.all(rounds.map((round) => (round.race ? strategyOf(round.race.sessionKey) : null))),
    Promise.all(rounds.map((round) => (round.race ? undercutsOf(round.race.sessionKey) : null))),
  ]);
  return {
    version: 20,
    year: catalog.year,
    builtAt: new Date().toISOString(),
    pace: carPace(rounds.map((round, index) => ({ round: round.round, label: round.label, digest: qualifying[index] }))),
    driverPace: driverPace(qualifying.map((digest) => ({ digest }))),
    headToHead: headToHead(rounds.map((round, index) => ({ round: round.round, label: round.label, qualifying: qualifying[index], race: races[index] }))),
    racecraft: racecraft(rounds.map((round, index) => ({ round: round.round, label: round.label, race: races[index] }))),
    stewards: stewards(rounds.map((round, index) => ({ round: round.round, label: round.label, qualifying: qualifyingStewards[index], race: raceStewards[index] }))),
    qualifyingRace: qualifyingRace(rounds.map((_, index) => ({ qualifying: qualifying[index], race: races[index] }))),
    pitCrews: pitCrews(rounds.map((round, index) => ({ round: round.round, label: round.label, pits: pits[index] }))),
    undercuts: seasonUndercuts(rounds.map((round, index) => ({ round: round.round, label: round.label, undercuts: undercuts[index] }))),
    wear: tyreWear(rounds.map((round, index) => ({ round: round.round, label: round.label, race: races[index], strategy: strategies[index] }))),
    strategy: seasonStrategy(rounds.map((round, index) => ({ round: round.round, label: round.label, strategy: strategies[index] }))),
    drivers: driverSeasons(rounds.map((round, index) => ({ round: round.round, label: round.label, qualifying: qualifying[index], race: races[index], qualifyingStewards: qualifyingStewards[index], raceStewards: raceStewards[index] }))),
    basis: basisOf(catalog),
  };
}

const building = new Map<number, Promise<SeasonData>>();

/** The stored season, rebuilt first if a session was stored since, or (current season) it is a few hours old. */
async function seasonFor(catalog: Catalog): Promise<SeasonData> {
  if (catalog.source === "fixtures") return buildSeason(catalog);
  const basis = basisOf(catalog);
  const stored = await readJson<SeasonData>(seasonKey(catalog.year));
  const current = catalog.year >= currentYear();
  const fresh = stored?.version === 20 && basis.every((sessionKey) => stored.basis.includes(sessionKey)) && (!current || Date.now() - Date.parse(stored.builtAt) < STALE_MS);
  if (fresh) return stored;
  // One build per season at a time on this server; others wait for it.
  let pending = building.get(catalog.year);
  if (!pending) {
    pending = buildSeason(catalog).then(async (built) => {
      await writeJson(seasonKey(catalog.year), built).catch(() => undefined);
      return built;
    });
    building.set(catalog.year, pending);
    pending.finally(() => building.delete(catalog.year)).catch(() => undefined);
  }
  return pending;
}

/** The season a page's `[year]` asks for; null for one outside FIRST_YEAR to now. */
export function seasonYearOf(value: string): number | null {
  const year = Number(value);
  return seasonYears().includes(year) ? year : null;
}

export async function getSeasonData(year: number): Promise<SeasonData> {
  "use cache";
  cacheLife("minutes");
  return seasonFor(await getCatalog(year));
}

/** One race in detail, from its stored digests (made and stored first if missing); null for a round without a stored race. */
export async function getRaceDetail(year: number, round: number): Promise<RaceDetail | null> {
  "use cache";
  cacheLife("minutes");
  const found = roundsOf(await getCatalog(year)).find((entry) => entry.round === round);
  if (!found?.race) return null;
  const sessionKey = found.race.sessionKey;
  const [race, strategy, pits, undercuts, stewards] = await Promise.all([
    raceDigestFor(sessionKey),
    strategyDigestFor(sessionKey),
    pitDigestFor(sessionKey),
    undercutDigestFor(sessionKey),
    stewardsDigestFor("race")(sessionKey),
  ]);
  return raceDetail({ year, round, label: found.label, sessionKey, race, strategy, pits, undercuts, stewards });
}

/** The round a race session is, in its season; null when it isn't a stored grand prix race (a sprint, say). */
export async function raceRoundOf(year: number, sessionKey: number): Promise<number | null> {
  "use cache";
  cacheLife("minutes");
  return roundsOf(await getCatalog(year)).find((entry) => entry.race?.sessionKey === sessionKey)?.round ?? null;
}

