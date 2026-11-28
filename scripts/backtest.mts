/**
 * Backtest of the stopped-car inference (M6). Reads sessions already ingested into the local store
 * (.cache/store, written by the app or `npm run ingest`) and compares what the detector says at
 * each yellow flag with what race control and the results say afterwards.
 *
 *   npm run backtest                 # default thresholds, writes docs/m6-backtest.md
 *   npm run backtest -- --sweep      # also tries other thresholds
 *   npm run backtest -- --learn      # also records marshal-sector positions for circuits
 *                                    # without MultiViewer data in data/marshal-sectors/
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env"; // CommonJS: no named exports in ES modules
import { createClient } from "@supabase/supabase-js";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { flagStateAt, type FlagGroup } from "@/lib/flags/state";
import { incidentsNear, namedIncidents } from "@/lib/incident/messages";
import { DETECTOR, findStoppedCars } from "@/lib/incident/stopped";
import { flaggedStretch, splitByStretch } from "@/lib/incident/stretch";
import { marshalSectors } from "@/lib/session/assemble";
import { TelemetryIndex } from "@/lib/session/telemetry";
import type { SessionMeta, TelemetryChunk } from "@/lib/session/types";

nextEnv.loadEnvConfig(process.cwd());
const STORE = process.env.STORE_DIR ?? path.join(process.cwd(), ".cache", "store");
// Learned positions live in Supabase when it is configured, else in data/marshal-sectors.
const db = process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }) : null;
type Observation = { arc: number; session_key: number; date: string; driver_number: number };

async function learnedFor(circuitKey: number): Promise<Record<string, Observation[]>> {
  if (db) {
    const { data, error } = await db.from("marshal_observations").select("sector, arc_dm, session_key, driver_number, stopped_at").eq("circuit_key", circuitKey);
    if (error) throw error;
    const out: Record<string, Observation[]> = {};
    for (const row of data) (out[row.sector] ??= []).push({ arc: row.arc_dm, session_key: row.session_key, date: row.stopped_at, driver_number: row.driver_number });
    return out;
  }
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), "data", "marshal-sectors", `${circuitKey}.json`), "utf8")).observations ?? {};
  } catch {
    return {};
  }
}
const read = <T,>(key: string): T | null => {
  try {
    return JSON.parse(gunzipSync(readFileSync(path.join(STORE, `${key}.gz`))).toString("utf8")) as T;
  } catch {
    return null;
  }
};

type Outcome = "right" | "wrong" | "unconfirmed" | "missed" | "empty";
type Case = {
  session: string;
  kind: string;
  at: string;
  flag: string;
  sector: number;
  detected: number[];
  contacts: number[];
  /** Stopped on track around the flag but outside the flagged stretch (not shown as involved). */
  elsewhere: number[];
  named: number[];
  outcome: Outcome;
  /** Detected stop inside the flagged sector (or its warning sector), by MultiViewer markers. */
  inSector: boolean | null;
  condition: string;
  circuitKey: number;
  sessionKey: number;
  /** Where the first detected car stopped, decimetres from the line, and how long before the flag. */
  arc: number | null;
  stopToFlagS: number | null;
  stoppedAt: string | null;
  multiviewer: boolean;
};

async function load() {
  const sessions: { meta: SessionMeta; telemetry: TelemetryIndex }[] = [];
  for (const key of readdirSync(path.join(STORE, "sessions"))) {
    const meta = read<SessionMeta>(`sessions/${key}/meta.json`);
    if (!meta || !meta.outline) continue;
    if (meta.marshal.source !== "multiviewer") {
      // Learned positions, leaving this session's own stops out (as the app does).
      const observations = await learnedFor(meta.session.circuit_key);
      if (Object.keys(observations).length) meta.marshal = marshalSectors(meta.outline, null, { count: null, observations }, meta.session.session_key);
    }
    const telemetry = new TelemetryIndex();
    let complete = true;
    for (const chunkWindow of meta.windows) {
      const chunk = read<TelemetryChunk>(`sessions/${key}/chunks-${chunkWindow.index}.json`) ?? read<TelemetryChunk>(`sessions/${key}/chunk-${chunkWindow.index}.json`);
      if (chunk) telemetry.add(chunk);
      else complete = false;
    }
    if (complete) sessions.push({ meta, telemetry });
  }
  return sessions;
}

/** Each distinct flag incident, when it was raised. */
function flagGroups(meta: SessionMeta): FlagGroup[] {
  // Look at the flag state right after every raise; a group keeps its first raise time, so the
  // last view of each group includes the warning sector raised a second later.
  const seen = new Map<number, FlagGroup>();
  for (const row of meta.raceControl) {
    if (row.scope !== "Sector" || (row.flag !== "YELLOW" && row.flag !== "DOUBLE YELLOW")) continue;
    for (const group of flagStateAt(meta.raceControl, Date.parse(row.date)).groups) seen.set(group.since, group);
  }
  return [...seen.values()].sort((first, second) => first.since - second.since);
}

function condition(meta: SessionMeta, at: number): string {
  const state = flagStateAt(meta.raceControl, at);
  if (state.red) return "red flag";
  if (state.safetyCar) return state.safetyCar.kind;
  const started = meta.raceControl.find((message) => message.message === "SESSION STARTED");
  if (started && at < Date.parse(started.date)) return "before start";
  const finish = meta.raceControl.filter((message) => message.flag === "CHEQUERED").map((message) => Date.parse(message.date));
  if (meta.kind === "race" && finish.length && at > Math.max(...finish)) return "after finish";
  return "green";
}

function run(sessions: Awaited<ReturnType<typeof load>>, params: typeof DETECTOR, evalAfterMs = 60_000): Case[] {
  const cases: Case[] = [];
  for (const { meta, telemetry } of sessions) {
    const incidents = namedIncidents(meta.raceControl, meta.meeting.gmt_offset ?? "00:00:00");
    const started = meta.raceControl.find((message) => message.message === "SESSION STARTED");
    const notBefore = (started ? Date.parse(started.date) : meta.span.start) + 20_000;
    for (const flagGroup of flagGroups(meta)) {
      if (!telemetry.covers(flagGroup.since) || !telemetry.hasPositionsNear(flagGroup.since)) continue;
      const inference = findStoppedCars({ flagAt: flagGroup.since, now: flagGroup.since + evalAfterMs, notBefore, outline: meta.outline!, cars: telemetry.cars, traces: telemetry.traces, pits: meta.pits, params });
      const named = [...new Set(incidentsNear(incidents, flagGroup.since).flatMap((incident) => incident.drivers))];
      // Score what the dashboard shows: with known sector limits, only cars stopped in the flagged stretch.
      const stretch = process.env.BACKTEST_NO_STRETCH ? null : flaggedStretch(meta, flagGroup.sector, flagGroup.sectors);
      const { here, elsewhere } = splitByStretch(meta, stretch, inference.cars);
      const detected = here.map((stoppedCar) => stoppedCar.driver);
      const retired = here.filter((stoppedCar) => stoppedCar.resumedAt === null && meta.results.some((result) => result.driver_number === stoppedCar.driver && result.dnf)).map((stoppedCar) => stoppedCar.driver);
      const truth = new Set([...named, ...retired]);
      const outcome: Outcome = detected.length
        ? detected.some((driver) => truth.has(driver)) ? "right" : truth.size ? "wrong" : "unconfirmed"
        : truth.size ? "missed" : "empty";
      cases.push({
        session: `${meta.session.year} ${meta.meeting.meeting_name} ${meta.session.session_name}`,
        kind: meta.kind,
        at: new Date(flagGroup.since).toISOString().slice(11, 19),
        flag: flagGroup.flag,
        sector: flagGroup.sector,
        detected,
        contacts: inference.contacts.map((contact) => contact.driver),
        named,
        outcome,
        inSector: inference.cars[0] ? (stretch ? here.includes(inference.cars[0]) : null) : null,
        elsewhere: elsewhere.map((stoppedCar) => stoppedCar.driver),
        condition: condition(meta, flagGroup.since),
        circuitKey: meta.session.circuit_key,
        sessionKey: meta.session.session_key,
        arc: inference.cars[0]?.arc ?? null,
        stopToFlagS: inference.cars[0] ? inference.cars[0].secondsBeforeFlag : null,
        stoppedAt: inference.cars[0] ? new Date(inference.cars[0].stoppedAt).toISOString() : null,
        multiviewer: meta.marshal.source === "multiviewer",
      });
    }
  }
  return cases;
}

const count = (cases: Case[], outcome: Outcome) => cases.filter((testCase) => testCase.outcome === outcome).length;
function summary(cases: Case[]) {
  const withCar = cases.filter((testCase) => testCase.detected.length);
  const located = withCar.filter((testCase) => testCase.inSector !== null);
  return {
    flags: cases.length,
    right: count(cases, "right"),
    wrong: count(cases, "wrong"),
    unconfirmed: count(cases, "unconfirmed"),
    missed: count(cases, "missed"),
    empty: count(cases, "empty"),
    inSector: `${located.filter((testCase) => testCase.inSector).length}/${located.length}`,
  };
}

const sessions = await load();
const all = run(sessions, DETECTOR);
const green = all.filter((testCase) => testCase.condition === "green");
const lines: string[] = [];
const table = (rows: Record<string, unknown>[]) => {
  const keys = Object.keys(rows[0] ?? {});
  return [`| ${keys.join(" | ")} |`, `| ${keys.map(() => "---").join(" | ")} |`, ...rows.map((row) => `| ${keys.map((key) => String(row[key])).join(" | ")} |`)].join("\n");
};

lines.push("# M6 backtest: stopped-car inference", "", `Generated by \`npm run backtest\` on ${new Date().toISOString().slice(0, 10)} from ${sessions.length} ingested sessions.`, "");
lines.push("Each yellow or double-yellow flag incident (a group of neighbouring sectors raised together) is evaluated one minute after it was raised, with the thresholds in `lib/incident/stopped.ts`.", "");
lines.push("Ground truth comes from data the detector does not use: race-control messages naming cars in an incident whose bracketed time is within 90 s before to 30 s after the flag, and cars that stopped for good and are classified as not finishing.", "");
lines.push("- **right**: a detected car is named by race control or retired there", "- **wrong**: race control named other cars, none detected", "- **unconfirmed**: a car was detected but nothing names it (a spin without a stewards' note is common)", "- **missed**: race control named cars but nothing was detected", "- **empty**: nothing detected and nothing named (debris, marshals, a car off line)", "- **in sector**: for circuits with MultiViewer markers, whether the first car to stop was inside the flagged stretch (cars stopped elsewhere are listed apart in the dashboard and not scored)", "");
lines.push("## Sessions", "", sessions.map((session) => `- ${session.meta.session.year} ${session.meta.meeting.meeting_name} ${session.meta.session.session_name} (${session.meta.session.session_key}, marshal sectors: ${session.meta.marshal.source})`).join("\n"), "");
lines.push("## Results", "", table([{ set: "all flags", ...summary(all) }, { set: "green-flag running only", ...summary(green) }, ...["VSC", "SC", "red flag", "before start", "after finish"].map((column) => ({ set: column, ...summary(all.filter((testCase) => testCase.condition === column)) })).filter((result) => result.flags > 0)]), "");
lines.push("## Every flag", "", table(all.map((testCase) => ({ session: testCase.session, time: testCase.at, flag: testCase.flag, sector: testCase.sector, during: testCase.condition, detected: testCase.detected.join(" ") || "–", elsewhere: testCase.elsewhere.join(" ") || "–", contact: testCase.contacts.join(" ") || "–", named: testCase.named.join(" ") || "–", outcome: testCase.outcome, "in sector": testCase.inSector === null ? "n/a" : testCase.inSector ? "yes" : "NO" }))), "");

if (process.argv.includes("--ablate")) {
  const variants: [string, typeof DETECTOR][] = [
    ["tuned: 30 km/h, 30 s look-back", DETECTOR],
    ["first guess: 20 km/h, 60 s", { ...DETECTOR, stopSpeed: 20, lookBackMs: 60_000 }],
    ["30 km/h, 60 s", { ...DETECTOR, lookBackMs: 60_000 }],
    ["20 km/h, 30 s", { ...DETECTOR, stopSpeed: 20 }],
  ];
  lines.push("## Variants (green-flag running)", "", table(variants.map(([name, params]) => ({ variant: name, ...summary(run(sessions, params).filter((testCase) => testCase.condition === "green")) }))), "");
}

if (process.argv.includes("--sweep")) {
  const rows: Record<string, unknown>[] = [];
  for (const stopSpeed of [10, 20, 30])
    for (const lookBackMs of [30_000, 60_000, 90_000])
      for (const afterFlagMs of [3000, 5000, 10_000]) {
        const result = summary(run(sessions, { ...DETECTOR, stopSpeed, lookBackMs, afterFlagMs }).filter((testCase) => testCase.condition === "green"));
        rows.push({ stopSpeed, lookBackS: lookBackMs / 1000, afterFlagS: afterFlagMs / 1000, ...result });
      }
  lines.push("## Threshold sweep (green-flag running)", "", table(rows), "");
}

if (process.argv.includes("--learn")) {
  // Clean observations only: green running, exactly one car, stopped within 15 s of the flag.
  const clean = all.filter((testCase) => testCase.condition === "green" && testCase.detected.length === 1 && testCase.arc !== null && Math.abs(testCase.stopToFlagS ?? 99) <= 15);
  // How good is this on circuits that do have markers?
  const check = clean.filter((testCase) => testCase.inSector !== null);
  lines.push("## Learned marshal-sector positions", "", `Clean observations (green running, one car, stopped within 15 s of the flag): ${clean.length}. On circuits with MultiViewer markers, ${check.filter((testCase) => testCase.inSector).length} of ${check.length} fall inside the flagged stretch.`, "");
  for (const ck of new Set(clean.filter((testCase) => !testCase.multiviewer).map((testCase) => testCase.circuitKey))) {
    const observations = await learnedFor(ck);
    const fresh: (Observation & { sector: number })[] = [];
    for (const testCase of clean.filter((testCase) => testCase.circuitKey === ck)) {
      const list = (observations[testCase.sector] ??= []);
      // One observation per car per session: a parked car re-flagged several times is one incident.
      if (list.some((observation) => observation.session_key === testCase.sessionKey && observation.driver_number === testCase.detected[0])) continue;
      const observation = { arc: Math.round(testCase.arc!), session_key: testCase.sessionKey, date: testCase.stoppedAt!, driver_number: testCase.detected[0] };
      list.push(observation);
      fresh.push({ ...observation, sector: testCase.sector });
    }
    if (db && fresh.length) {
      const { error } = await db.from("marshal_observations").upsert(
        fresh.map((observation) => ({ circuit_key: ck, sector: observation.sector, arc_dm: observation.arc, session_key: observation.session_key, driver_number: observation.driver_number, stopped_at: observation.date })),
        { onConflict: "circuit_key,sector,session_key,driver_number", ignoreDuplicates: true },
      );
      if (error) throw error;
    } else if (!db) {
      const file = path.join(process.cwd(), "data", "marshal-sectors", `${ck}.json`);
      let existing: Record<string, unknown> = {};
      try {
        existing = JSON.parse(readFileSync(file, "utf8"));
      } catch {}
      writeFileSync(file, JSON.stringify({ circuit_key: ck, ...existing, observations }, null, 2) + "\n");
    }
    lines.push(`- circuit ${ck}: ${Object.entries(observations).map(([sector, observations]) => `sector ${sector} × ${observations.length}`).join(", ")}${db ? " (Supabase)" : ""}`);
  }
  lines.push("");
}

const out = path.join(process.cwd(), "docs", "m6-backtest.md");
writeFileSync(out, lines.join("\n"));
console.log(JSON.stringify({ sessions: sessions.length, all: summary(all), green: summary(green) }, null, 1));
console.log(`wrote ${out}`);
