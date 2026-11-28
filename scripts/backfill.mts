/**
 * Fill in what the homepage needs for sessions that were stored before it existed.
 *
 *   npm run backfill                    # summaries and circuit outlines for every stored session (no OpenF1 calls)
 *   npm run backfill -- --standings     # also championship standings after each race and sprint, 2023 onwards
 *   npm run backfill -- --stints        # also tyre stints for stored races and sprints (1 OpenF1 request each)
 *
 * Uses the same store as the app (Supabase when SUPABASE_URL and SUPABASE_SECRET_KEY are set in
 * .env.local, otherwise .cache/store). Safe to re-run: anything already there is skipped.
 * Run standings on their own, not while another download is using OpenF1's request allowance.
 */
import nextEnv from "@next/env"; // CommonJS: no named exports in ES modules

nextEnv.loadEnvConfig(process.cwd());

const { sessionIndex } = await import("@/lib/storage/session-index");
const { getStore, readJson, writeJson } = await import("@/lib/storage/store");
const { openf1 } = await import("@/lib/openf1/client");
type Stint = import("@/lib/openf1/types").Stint;
const { metaKey, summaryKey, writeDerived } = await import("@/lib/session/ingest");
const { cachedStandings, standingsAfter } = await import("@/lib/session/championship");
const { getCatalog } = await import("@/lib/session/source");
const { FIRST_YEAR } = await import("@/lib/session/catalog");
type SessionMeta = import("@/lib/session/types").SessionMeta;

const index = sessionIndex();
const stored = [...(await index.complete())].sort((first, second) => first - second);
console.log(`${stored.length} stored sessions`);

let written = 0;
for (const key of stored) {
  if (await readJson(summaryKey(key))) continue;
  const meta = await readJson<SessionMeta>(metaKey(key));
  if (!meta) {
    console.log(`${key}: no metadata, skipped`);
    continue;
  }
  const bytes = await writeDerived(meta);
  await index.added(key, bytes, false);
  written++;
  console.log(`${key} ${meta.meeting.meeting_name} ${meta.session.session_name}: summary${meta.outline ? " and outline" : ""}`);
}
console.log(`summaries written: ${written}`);

if (process.argv.includes("--stints")) {
  let added = 0;
  for (const key of stored) {
    const meta = await readJson<SessionMeta>(metaKey(key));
    if (!meta || meta.kind !== "race" || meta.stints) continue;
    const before = (await getStore().getRaw(metaKey(key)))?.length ?? 0;
    meta.stints = await openf1<Stint>("stints", { session_key: key });
    const after = await writeJson(metaKey(key), meta);
    await index.added(key, after - before, false);
    added++;
    console.log(`${key} ${meta.meeting.meeting_name} ${meta.session.session_name}: ${meta.stints.length} stints`);
  }
  console.log(`stints added: ${added}`);
}

if (process.argv.includes("--standings")) {
  const now = Date.now();
  for (let year = FIRST_YEAR; year <= new Date().getUTCFullYear(); year++) {
    const catalog = await getCatalog(year);
    for (const meeting of catalog.meetings) {
      for (const session of meeting.sessions) {
        if ((session.name !== "Race" && session.name !== "Sprint") || !session.available || Date.parse(session.dateEnd) > now) continue;
        if ((await cachedStandings(session.sessionKey))?.people) continue;
        const standings = await standingsAfter(session.sessionKey, session.dateEnd).catch((error: unknown) => {
          console.log(`${session.sessionKey} ${meeting.name} ${session.name}: FAILED ${error instanceof Error ? error.message : error}`);
          return null;
        });
        if (standings) console.log(`${session.sessionKey} ${meeting.name} ${session.name}: standings, ${standings.drivers.length} drivers`);
      }
    }
  }
}
console.log("BACKFILL DONE");
