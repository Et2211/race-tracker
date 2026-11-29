/**
 * Write data/circuit-shapes.json: a small outline of every circuit on the calendar since 2023, for
 * the loading animation (a circuit drawn before a session's own data has arrived).
 *
 *   npm run circuit-shapes
 *
 * Reads the outlines the app already stores per circuit (circuits/<key>.json, from each circuit's
 * newest stored session), from the same store as the app (Supabase when SUPABASE_URL and
 * SUPABASE_SECRET_KEY are set in .env.local, otherwise .cache/store). Makes no OpenF1 calls
 * beyond a season list the store doesn't have. Re-run when the calendar gains a circuit.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import nextEnv from "@next/env"; // CommonJS: no named exports in ES modules

nextEnv.loadEnvConfig(process.cwd());

const { readJson } = await import("@/lib/storage/store");
const { circuitKeyPath } = await import("@/lib/session/ingest");
const { getCatalog } = await import("@/lib/session/source");
const { FIRST_YEAR } = await import("@/lib/session/catalog");
const { pathPoints, simplify } = await import("@/lib/track/simplify");
type CircuitShape = import("@/lib/session/summary").CircuitShape;
type LoaderShape = import("@/lib/track/loader-shapes").LoaderShape;

// Within 1.5 units of the 600 × 410 box: invisible at loader size, a fraction of the points.
const TOLERANCE = 1.5;

const circuits = new Map<number, string>();
for (let year = FIRST_YEAR; year <= new Date().getUTCFullYear(); year++) {
  for (const meeting of (await getCatalog(year, new Set())).meetings) circuits.set(meeting.circuitKey, meeting.circuit);
}

const shapes: LoaderShape[] = [];
const missing: string[] = [];
for (const [circuitKey, name] of circuits) {
  const stored = await readJson<CircuitShape>(circuitKeyPath(circuitKey));
  if (!stored) {
    missing.push(`${name} (${circuitKey})`);
    continue;
  }
  const points = simplify(pathPoints(stored.path), TOLERANCE).map((point) => `${Math.round(point.x)} ${Math.round(point.y)}`);
  shapes.push({ circuitKey, name, path: `M${points.join(" L")} Z`, startX: Math.round(stored.startX), startY: Math.round(stored.startY) });
}
shapes.sort((first, second) => first.name.localeCompare(second.name));

const file = path.join(process.cwd(), "data", "circuit-shapes.json");
await writeFile(file, `${JSON.stringify(shapes, null, 1)}\n`);
const bytes = shapes.reduce((sum, shape) => sum + shape.path.length, 0);
console.log(`${shapes.length} circuits, ${Math.round(bytes / 1024)} KB of paths → ${path.relative(process.cwd(), file)}`);
if (missing.length) console.log(`No stored outline yet: ${missing.join(", ")}`);
