/**
 * Live mode, end to end without an account or network: the fake OpenF1 replays the recorded
 * Madrid race (the lap-14 window) in real time. Three relays connect overlapping like the cron
 * job starts them; then nobody is connected for 20 s; then a fourth relay starts and must fill
 * that gap from REST. Meanwhile a viewer reads the shared tick every two seconds as the browser does,
 * through a stand-in for the CDN that can answer with slightly old copies.
 * Checked against the source:
 *   - no second of car data with samples in the source is missing (hand-overs and the gap),
 *   - every stored second holds exactly the source's samples (nothing dropped or doubled),
 *   - every lap finished during the run is stored once, in its final version,
 *   - the viewer ends up with exactly what is stored, including seconds filled in behind it.
 *
 *   npm run test:live                          (~100 s, in memory)
 *   TEST_LIVE_SUPABASE=1 npm run test:live     (against Supabase per .env.local; clears its rows after)
 */
import { spawn } from "node:child_process";
import nextEnv from "@next/env";

const SUPABASE = process.env.TEST_LIVE_SUPABASE === "1";
if (SUPABASE) nextEnv.loadEnvConfig(process.cwd());

const PORT = 4110;
const base = `http://localhost:${PORT}`;
Object.assign(process.env, {
  OPENF1_API_BASE: `${base}/v1`,
  // The fake's TCP listener: its WebSocket one does not work on Node 26 (an aedes problem). The
  // relay code is the same either way; the WebSocket transport is checked against the real
  // broker by `npm run live:check`.
  OPENF1_MQTT_URL: `mqtt://localhost:${PORT + 1}`,
  OPENF1_USERNAME: "fake",
  OPENF1_PASSWORD: "fake",
  LIVE_STORE: SUPABASE ? "" : "memory",
});
if (!SUPABASE) delete process.env.SUPABASE_URL;

const fake = spawn("npx", ["tsx", "--tsconfig", "scripts/tsconfig.json", "scripts/fake-openf1.mts", "--fixtures", "--session", "11369", "--at", "2026-09-13T13:26:35Z", "--port", String(PORT)], {
  env: { ...process.env, SUPABASE_URL: "" },
  stdio: ["ignore", "pipe", "inherit"],
  detached: true, // its own process group, so stopping it also stops the tsx child holding the port
});
const stopFake = () => {
  try {
    process.kill(-fake.pid!, "SIGTERM");
  } catch {
    fake.kill();
  }
};
await new Promise<void>((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("the fake OpenF1 did not start")), 60_000);
  fake.stdout!.on("data", (chunk: Buffer) => {
    if (chunk.toString().includes("fake OpenF1 on")) {
      clearTimeout(timer);
      resolve();
    }
  });
});

const failures: string[] = [];
const check = (ok: boolean, what: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures.push(what);
};

try {
  const { runRelay } = await import("@/lib/live/relay");
  const { liveStore } = await import("@/lib/live/store");
  const { decodeBucket } = await import("@/lib/live/buckets");
  const { accessToken } = await import("@/lib/openf1/auth");
  const store = liveStore();
  const SESSION = 11369;
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // Three relays, 25 s each, started 12 s apart: always at least one connected, hand-overs overlap.
  // TEST_RELAY_MS shortens them, to check this test notices gaps between relays.
  const RELAY_MS = Number(process.env.TEST_RELAY_MS ?? 25_000);
  const started = Date.now();

  // A viewer, reading the shared tick as the browser does: through a CDN that may answer with a
  // copy up to two ticks old, in answers of at most 8 seconds of car data (the relay filling the
  // gap below writes far more at once), following `?after=` when told to.
  const { buildTick, sharedTick } = await import("@/lib/live/tick");
  const { planTick } = await import("@/lib/live/sync");
  const { rowKey } = await import("@/lib/live/topics");
  type RowTopic = import("@/lib/live/topics").RowTopic;
  type AnyTick = Awaited<ReturnType<typeof buildTick>>;
  const cdn = new Map<string, AnyTick[]>();
  let cdnStale = 2;
  const viewer = { rows: new Map<string, string>(), seconds: new Map<number, string>(), cursors: { rows: 0, buckets: 0 }, behind: 0, continued: 0 };
  const poll = async () => {
    let after: number | null = null;
    for (let guard = 0; guard < 500; guard++) {
      const fresh: AnyTick = after === null ? await sharedTick(store, SESSION, 8) : await buildTick(store, SESSION, after, 8);
      const kept: AnyTick[] = [fresh, ...(cdn.get(String(after)) ?? [])].slice(0, 3);
      cdn.set(String(after), kept);
      const tick: AnyTick = kept[Math.floor(Math.random() * Math.min(kept.length, cdnStale + 1))];
      const plan = planTick(viewer.cursors, tick);
      if ("behind" in plan) {
        viewer.behind++;
        after = plan.next;
        continue;
      }
      for (const row of plan.rows) viewer.rows.set(`${row.topic}|${rowKey(row.topic as RowTopic, row.payload)}`, JSON.stringify(row.payload));
      for (const chunk of tick.chunks.filter((chunk) => chunk.rev > viewer.cursors.buckets)) viewer.seconds.set(chunk.chunk.from / 1000, JSON.stringify(chunk.chunk));
      viewer.cursors = plan.cursors;
      if (plan.next === null) return;
      viewer.continued++;
      after = plan.next;
    }
    throw new Error("the viewer never caught up");
  };
  let polling: Promise<unknown> = Promise.resolve();
  const viewing = setInterval(() => {
    polling = polling.then(poll).catch((error: unknown) => failures.push(`viewer: ${error instanceof Error ? error.message : error}`));
  }, 2000);

  const relay = (at: number, ms: number) => async () => {
    await sleep(at);
    return runRelay({ sessionKey: SESSION, durationMs: ms, store, log: (line) => console.log(`  relay@${at / 1000}s: ${line}`) });
  };
  const reports = await Promise.all([relay(0, RELAY_MS)(), relay(12_000, RELAY_MS)(), relay(24_000, RELAY_MS)()]);
  // Nobody connected for 20 s; then a relay that must notice and fill the gap.
  const gapFrom = Math.floor(Date.now() / 1000);
  reports.push(await relay(20_000, 20_000)());
  check(reports.at(-1)!.caughtUp !== null && reports.at(-1)!.caughtUp!.from <= gapFrom, "the relay after a gap filled it from REST");
  clearInterval(viewing);
  await polling;
  cdnStale = 0; // writes have stopped: the CDN's copies expire
  await poll();
  check(viewer.continued > 0, `the viewer followed continuations when a tick could not hold everything (${viewer.continued} times; fell behind ${viewer.behind} times)`);
  console.log(`relays ran for ${Math.round((Date.now() - started) / 1000)} s; messages: ${reports.map((report) => report.messages).join(", ")}`);
  check(reports.every((report) => report.error === null), "every relay ended without an error");

  // Car data: compare each stored second with the source.
  const status = await store.status(SESSION);
  check(status.firstSecond !== null && status.lastSecond !== null, `car data was stored (${status.lastSecond !== null && status.firstSecond !== null ? status.lastSecond - status.firstSecond + 1 : 0} seconds spanned)`);
  const token = await accessToken();
  const rest = async <T,>(endpoint: string, query: string): Promise<T[]> => {
    const res = await fetch(`${base}/v1/${endpoint}?session_key=${SESSION}${query}`, { headers: { Authorization: `Bearer ${token}` } });
    return res.status === 404 ? [] : ((await res.json()) as T[]);
  };
  const from = new Date(status.firstSecond! * 1000).toISOString();
  const to = new Date((status.lastSecond! + 1) * 1000).toISOString();
  const source = new Map<number, number>();
  for (const endpoint of ["location", "car_data"]) {
    for (const row of await rest<{ date: string }>(endpoint, `&date>=${from}&date<${to}`)) {
      const second = Math.floor(Date.parse(row.date) / 1000);
      source.set(second, (source.get(second) ?? 0) + 1);
    }
  }
  const stored = new Map((await store.bucketsBetween(SESSION, status.firstSecond!, status.lastSecond! + 1)).map((bucket) => [bucket.second, bucket]));
  const missing = [...source.keys()].filter((second) => !stored.has(second));
  check(missing.length === 0, `no second of car data missing (${source.size} seconds in the source, ${missing.length} missing${missing.length ? `: ${missing.slice(0, 5).map((second) => new Date(second * 1000).toISOString().slice(11, 19)).join(", ")}` : ""})`);
  let wrong = 0;
  for (const [second, storedBucket] of stored) {
    const bucket = decodeBucket(second, storedBucket.data);
    if (bucket.location.length + bucket.carData.length !== (source.get(second) ?? 0)) wrong++;
  }
  check(wrong === 0, `every stored second holds exactly the source's samples (${wrong} of ${stored.size} differ)`);

  // The viewer saw everything, including seconds filled in behind its cursor.
  const { piece } = await import("@/lib/live/tick");
  const allStored = await store.bucketsBetween(SESSION, status.firstSecond!, status.lastSecond! + 1);
  const viewerMissing = allStored.filter((bucket) => viewer.seconds.get(bucket.second) !== JSON.stringify(piece(bucket.second, bucket.data))).length;
  check(viewerMissing === 0, `the viewer received every stored second in its final version (${allStored.length} seconds, ${viewerMissing} missing or stale)`);

  // Laps: each finished lap once, final version.
  const rows = [];
  for (let rev = 0; ; ) {
    const page = await store.rowsSince(SESSION, rev);
    rows.push(...page);
    if (page.length === 0) break;
    rev = page[page.length - 1].rev;
  }
  const viewerStale = rows.filter((row) => viewer.rows.get(`${row.topic}|${row.key}`) !== JSON.stringify(row.payload)).length;
  check(viewerStale === 0, `the viewer received every stored record in its final version (${rows.length} records, ${viewerStale} missing or stale)`);
  const laps = rows.filter((row) => row.topic === "laps");
  check(new Set(laps.map((lap) => lap.key)).size === laps.length, `each lap stored once (${laps.length} laps)`);
  const sourceLaps = await rest<{ driver_number: number; lap_number: number; date_start: string; lap_duration: number | null }>("laps", "");
  const cutoff = Date.now() - 6_000; // finished comfortably before the last relay stopped
  const finished = sourceLaps.filter((sourceLap) => sourceLap.lap_duration !== null && Date.parse(sourceLap.date_start) + sourceLap.lap_duration * 1000 < cutoff && Date.parse(sourceLap.date_start) + sourceLap.lap_duration * 1000 > started);
  const byKey = new Map(laps.map((lap) => [lap.key, lap.payload as { lap_duration: number | null }]));
  const stale = finished.filter((lap) => byKey.get(`${lap.driver_number}|${lap.lap_number}`)?.lap_duration !== lap.lap_duration);
  check(finished.length > 0 && stale.length === 0, `laps finished during the test are stored in their final version (${finished.length} laps, ${stale.length} stale)`);
} catch (error) {
  failures.push(error instanceof Error ? error.message : String(error));
  console.error(error);
} finally {
  if (SUPABASE) {
    const { liveStore } = await import("@/lib/live/store");
    await liveStore().clear(11369).catch((error: unknown) => console.error("could not clear the test rows", error));
  }
  stopFake();
}

console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nlive mode: all checks passed");
process.exit(failures.length ? 1 : 0);
