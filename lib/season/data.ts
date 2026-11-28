import "server-only";
import { cacheLife } from "next/cache";
import { FIRST_YEAR, type Catalog } from "@/lib/session/catalog";
import { storedSessionMeta } from "@/lib/session/ingest";
import { dataMode, ensureMeta, getCatalog } from "@/lib/session/source";
import type { SessionMeta } from "@/lib/session/types";
import { readJson, writeJson } from "@/lib/storage/store";
import { carPace, qualifyingDigest, type CarPace, type QualifyingDigest } from "./car-pace";

/**
 * A season's analysis, built from stored sessions only (never downloads, never asks OpenF1), in
 * two layers so it stays cheap as features are added:
 *  - a small digest per session (`season/digest/v1/<key>.json`), made once from its metadata;
 *  - the season (`season/v1/<year>.json`), rebuilt from digests when a new session is stored, and
 *    for the current season at most every few hours.
 */
export type SeasonData = {
  version: 1;
  year: number;
  builtAt: string;
  pace: CarPace;
  /** Qualifying sessions it was built from, to tell when it is out of date. */
  basis: number[];
};

export const seasonYears = () => {
  const now = new Date().getUTCFullYear();
  return Array.from({ length: now - FIRST_YEAR + 1 }, (_, index) => now - index);
};

const digestKey = (sessionKey: number) => `season/digest/v1/${sessionKey}.json`;
const seasonKey = (year: number) => `season/v1/${year}.json`;
const STALE_MS = 6 * 60 * 60_000;

/** The session's stored metadata; in fixture mode the recorded one. Null if it isn't stored. */
async function storedMetaOf(sessionKey: number): Promise<SessionMeta | null> {
  if (dataMode() === "fixtures") return ensureMeta(sessionKey).catch(() => null);
  return storedSessionMeta(sessionKey);
}

async function digestFor(sessionKey: number): Promise<QualifyingDigest | null> {
  const fixtures = dataMode() === "fixtures";
  const cached = fixtures ? null : await readJson<QualifyingDigest>(digestKey(sessionKey));
  if (cached?.version === 1) return cached;
  const meta = await storedMetaOf(sessionKey);
  if (!meta) return null;
  const digest = qualifyingDigest(meta.session, meta.drivers, meta.results);
  if (!fixtures) await writeJson(digestKey(sessionKey), digest).catch(() => undefined);
  return digest;
}

/**
 * The season's rounds so far (numbered as the calendar numbers them, cancelled ones left out),
 * each with its main qualifying if stored. Sprint qualifying is a different format and left out.
 */
function roundsOf(catalog: Catalog) {
  let round = 0;
  return catalog.meetings
    .filter((meeting) => !meeting.cancelled)
    .map((meeting) => ({ round: ++round, label: meeting.circuit, started: Date.parse(meeting.dateStart) < Date.now(), qualifying: meeting.sessions.find((session) => session.name === "Qualifying" && session.downloaded) ?? null }))
    .filter((round) => round.started);
}

async function buildSeason(catalog: Catalog): Promise<SeasonData> {
  return seasonFrom(catalog, digestFor);
}

/** The season from its calendar and a way to get each qualifying's digest (exported for checks that must not write). */
export async function seasonFrom(catalog: Catalog, digestOf: (sessionKey: number) => Promise<QualifyingDigest | null>): Promise<SeasonData> {
  const rounds = roundsOf(catalog);
  const digests = await Promise.all(rounds.map((round) => (round.qualifying ? digestOf(round.qualifying.sessionKey) : null)));
  return {
    version: 1,
    year: catalog.year,
    builtAt: new Date().toISOString(),
    pace: carPace(rounds.map((round, index) => ({ round: round.round, label: round.label, digest: digests[index] }))),
    basis: rounds.flatMap((round) => (round.qualifying ? [round.qualifying.sessionKey] : [])),
  };
}

const building = new Map<number, Promise<SeasonData>>();

/** The stored season, rebuilt first if a session was stored since, or (current season) it is a few hours old. */
async function seasonFor(catalog: Catalog): Promise<SeasonData> {
  if (catalog.source === "fixtures") return buildSeason(catalog);
  const basis = roundsOf(catalog).flatMap((round) => (round.qualifying ? [round.qualifying.sessionKey] : []));
  const stored = await readJson<SeasonData>(seasonKey(catalog.year));
  const current = catalog.year >= new Date().getUTCFullYear();
  const fresh = stored?.version === 1 && basis.every((basi) => stored.basis.includes(basi)) && (!current || Date.now() - Date.parse(stored.builtAt) < STALE_MS);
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

export async function getSeasonData(year: number): Promise<SeasonData> {
  "use cache";
  cacheLife("minutes");
  return seasonFor(await getCatalog(year));
}
