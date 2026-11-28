import "server-only";
import { supabase, supabaseConfigured } from "@/lib/storage/supabase";
import type { StoredBucket } from "./buckets";
import { newestPerRecord } from "./topics";

/** Where relays write the live feed and readers fetch it: Supabase, or memory without it (development). */
export type LiveRowWrite = { topic: string; key: string; msg_id: number | null; payload: Record<string, unknown> };
export type LiveRowRead = { topic: string; key: string; payload: Record<string, unknown>; rev: number };
export type LiveStatus = { firstSecond: number | null; lastSecond: number | null; lastRev: number; lastBucketRev: number; relaysAlive: number; lastSeen: string | null };
export type LiveBucketRead = { second: number; data: string; rev: number };
export type Heartbeat = { relayId: string; sessionKey: number; subscribedAt: string | null; messages: number; note?: string | null };
export type CalendarSession = { session_key: number; session_name: string; meeting_name: string; date_start: string; date_end: string; live_only?: boolean };

/** Rows per read. Supabase returns at most 1,000 rows from a function call, so pages are that size. */
export const LIVE_PAGE = 1000;

export interface LiveStore {
  upsertRows(sessionKey: number, rows: LiveRowWrite[]): Promise<number>;
  putBuckets(sessionKey: number, buckets: StoredBucket[]): Promise<number>;
  /** At most LIVE_PAGE rows changed after `rev`, oldest change first. */
  rowsSince(sessionKey: number, rev: number): Promise<LiveRowRead[]>;
  /** At most `limit` (default LIVE_PAGE) seconds of car data written or improved after `rev`, oldest change first. */
  bucketsSince(sessionKey: number, rev: number, limit?: number): Promise<LiveBucketRead[]>;
  /**
   * Where the shared live tick starts: one below the oldest revision among the newest `seconds`
   * seconds of car data, so the tick holds roughly that many seconds of changes; 0 with none yet.
   */
  windowStart(sessionKey: number, seconds: number): Promise<number>;
  bucketsBetween(sessionKey: number, from: number, to: number): Promise<{ second: number; data: string }[]>;
  status(sessionKey: number): Promise<LiveStatus>;
  heartbeat(beat: Heartbeat): Promise<void>;
  /** The scheduled session running now (±margins), from the calendar; null without one. */
  sessionNow(): Promise<CalendarSession | null>;
  /** One session from the calendar, on now or not; null if the calendar does not have it. */
  session(sessionKey: number): Promise<CalendarSession | null>;
  clear(sessionKey: number): Promise<void>;
}

class SupabaseLiveStore implements LiveStore {
  private async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await supabase().rpc(fn, args);
    if (error) throw new Error(`${fn}: ${error.message}`);
    return data as T;
  }
  upsertRows(sessionKey: number, rows: LiveRowWrite[]) {
    // Postgres refuses one statement that updates the same record twice.
    const unique = newestPerRecord(rows);
    return unique.length ? this.rpc<number>("live_upsert_rows", { p_session_key: sessionKey, p_rows: unique }) : Promise.resolve(0);
  }
  putBuckets(sessionKey: number, buckets: StoredBucket[]) {
    return buckets.length ? this.rpc<number>("live_put_buckets", { p_session_key: sessionKey, p_buckets: buckets }) : Promise.resolve(0);
  }
  async rowsSince(sessionKey: number, rev: number) {
    const rows = await this.rpc<LiveRowRead[]>("live_rows_since", { p_session_key: sessionKey, p_rev: rev, p_limit: LIVE_PAGE });
    return rows.map((row) => ({ ...row, rev: Number(row.rev) }));
  }
  async bucketsSince(sessionKey: number, rev: number, limit = LIVE_PAGE) {
    const rows = await this.rpc<LiveBucketRead[]>("live_buckets_since", { p_session_key: sessionKey, p_rev: rev, p_limit: limit });
    return rows.map((row) => ({ second: Number(row.second), data: row.data, rev: Number(row.rev) }));
  }
  async windowStart(sessionKey: number, seconds: number) {
    const last = await supabase().from("live_buckets").select("second").eq("session_key", sessionKey).order("second", { ascending: false }).limit(1).maybeSingle();
    if (last.error) throw new Error(`live_buckets: ${last.error.message}`);
    if (!last.data) return 0;
    const oldest = await supabase()
      .from("live_buckets")
      .select("rev")
      .eq("session_key", sessionKey)
      .gte("second", Number(last.data.second) - seconds + 1)
      .order("rev", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (oldest.error) throw new Error(`live_buckets: ${oldest.error.message}`);
    return oldest.data ? Math.max(0, Number(oldest.data.rev) - 1) : 0;
  }
  async bucketsBetween(sessionKey: number, from: number, to: number) {
    const rows = await this.rpc<{ second: number; data: string }[]>("live_buckets_between", { p_session_key: sessionKey, p_from: from, p_to: to });
    return rows.map((row) => ({ second: Number(row.second), data: row.data }));
  }
  async status(sessionKey: number): Promise<LiveStatus> {
    const [status] = await this.rpc<{ first_second: number | null; last_second: number | null; last_rev: number | null; last_bucket_rev: number | null; relays_alive: number; last_seen: string | null }[]>("live_status", { p_session_key: sessionKey });
    return {
      firstSecond: status?.first_second === null || status?.first_second === undefined ? null : Number(status.first_second),
      lastSecond: status?.last_second === null || status?.last_second === undefined ? null : Number(status.last_second),
      lastRev: Number(status?.last_rev ?? 0),
      lastBucketRev: Number(status?.last_bucket_rev ?? 0),
      relaysAlive: status?.relays_alive ?? 0,
      lastSeen: status?.last_seen ?? null,
    };
  }
  async heartbeat(beat: Heartbeat) {
    const { error } = await supabase()
      .from("live_relays")
      .upsert({ relay_id: beat.relayId, session_key: beat.sessionKey, subscribed_at: beat.subscribedAt, last_seen: new Date().toISOString(), messages: beat.messages, note: beat.note ?? null });
    if (error) throw new Error(`live_relays: ${error.message}`);
  }
  async sessionNow() {
    const rows = await this.rpc<CalendarSession[]>("live_session_now", {});
    return rows[0] ?? null;
  }
  async session(sessionKey: number) {
    const { data, error } = await supabase()
      .from("session_calendar")
      .select("session_key, session_name, meeting_name, date_start, date_end, live_only")
      .eq("session_key", sessionKey)
      .maybeSingle();
    if (error) throw new Error(`session_calendar: ${error.message}`);
    return (data as CalendarSession | null) ?? null;
  }
  async clear(sessionKey: number) {
    await this.rpc<void>("live_clear", { p_session_key: sessionKey });
  }
}

/** Values that are set (not null) in a row: a REST row may fill in a version from the feed with fewer. */
const setFields = (payload: Record<string, unknown>) => Object.values(payload).filter((value) => value !== null && value !== undefined).length;

/** Same rules as the SQL functions (see the live migrations), in this process only. */
class MemoryLiveStore implements LiveStore {
  private rows = new Map<string, { sessionKey: number; topic: string; key: string; msgId: number | null; payload: Record<string, unknown>; rev: number }>();
  private buckets = new Map<string, { sessionKey: number; second: number; samples: number; data: string; rev: number }>();
  private relays = new Map<string, Heartbeat & { lastSeen: number }>();
  private rev = 0;

  async upsertRows(sessionKey: number, rows: LiveRowWrite[]) {
    let changed = 0;
    for (const row of newestPerRecord(rows)) {
      const id = `${sessionKey}|${row.topic}|${row.key}`;
      const old = this.rows.get(id);
      const replace =
        !old ||
        (row.msg_id !== null && (old.msgId === null || row.msg_id > old.msgId)) ||
        (row.msg_id === null && old.msgId === null && JSON.stringify(old.payload) !== JSON.stringify(row.payload)) ||
        (row.msg_id === null && old.msgId !== null && setFields(row.payload) > setFields(old.payload));
      if (replace) {
        this.rows.set(id, { sessionKey, topic: row.topic, key: row.key, msgId: row.msg_id ?? old?.msgId ?? null, payload: row.payload, rev: ++this.rev });
        changed++;
      }
    }
    return changed;
  }
  async putBuckets(sessionKey: number, buckets: StoredBucket[]) {
    let added = 0;
    for (const bucket of buckets) {
      const id = `${sessionKey}|${bucket.second}`;
      const old = this.buckets.get(id);
      if (old && bucket.samples <= old.samples) continue;
      this.buckets.set(id, { sessionKey, second: bucket.second, samples: bucket.samples, data: bucket.data, rev: ++this.rev });
      added++;
    }
    return added;
  }
  async rowsSince(sessionKey: number, rev: number) {
    return [...this.rows.values()]
      .filter((row) => row.sessionKey === sessionKey && row.rev > rev)
      .sort((first, second) => first.rev - second.rev)
      .slice(0, LIVE_PAGE)
      .map(({ topic, key, payload, rev: revision }) => ({ topic, key, payload, rev: revision }));
  }
  async bucketsSince(sessionKey: number, rev: number, limit = LIVE_PAGE) {
    return [...this.buckets.values()]
      .filter((bucket) => bucket.sessionKey === sessionKey && bucket.rev > rev)
      .sort((first, second) => first.rev - second.rev)
      .slice(0, limit)
      .map(({ second, data, rev: revision }) => ({ second, data, rev: revision }));
  }
  async windowStart(sessionKey: number, seconds: number) {
    const mine = [...this.buckets.values()].filter((bucket) => bucket.sessionKey === sessionKey);
    if (mine.length === 0) return 0;
    const last = Math.max(...mine.map((bucket) => bucket.second));
    return Math.max(0, Math.min(...mine.filter((bucket) => bucket.second > last - seconds).map((bucket) => bucket.rev)) - 1);
  }
  async bucketsBetween(sessionKey: number, from: number, to: number) {
    return [...this.buckets.values()].filter((bucket) => bucket.sessionKey === sessionKey && bucket.second >= from && bucket.second < to).sort((earlier, later) => earlier.second - later.second).map(({ second, data }) => ({ second, data }));
  }
  async status(sessionKey: number) {
    const buckets = [...this.buckets.values()].filter((bucket) => bucket.sessionKey === sessionKey);
    const seconds = buckets.map((bucket) => bucket.second);
    const revs = [...this.rows.values()].filter((row) => row.sessionKey === sessionKey).map((row) => row.rev);
    const relays = [...this.relays.values()].filter((relay) => relay.sessionKey === sessionKey);
    const lastSeen = relays.length ? Math.max(...relays.map((relay) => relay.lastSeen)) : null;
    return {
      firstSecond: seconds.length ? Math.min(...seconds) : null,
      lastSecond: seconds.length ? Math.max(...seconds) : null,
      lastRev: revs.length ? Math.max(...revs) : 0,
      lastBucketRev: buckets.length ? Math.max(...buckets.map((bucket) => bucket.rev)) : 0,
      relaysAlive: relays.filter((relay) => relay.lastSeen > Date.now() - 20_000 && !(relay.note ?? "").startsWith("ended")).length,
      lastSeen: lastSeen === null ? null : new Date(lastSeen).toISOString(),
    };
  }
  async heartbeat(beat: Heartbeat) {
    this.relays.set(beat.relayId, { ...beat, lastSeen: Date.now() });
  }
  async sessionNow() {
    return null; // no calendar without Supabase; start relays with ?session=<key>
  }
  async session() {
    return null;
  }
  async clear(sessionKey: number) {
    for (const [id, row] of this.rows) if (row.sessionKey === sessionKey) this.rows.delete(id);
    for (const [id, bucket] of this.buckets) if (bucket.sessionKey === sessionKey) this.buckets.delete(id);
    for (const [id, relay] of this.relays) if (relay.sessionKey === sessionKey) this.relays.delete(id);
  }
}

const globalScope = globalThis as { __liveMemoryStore?: MemoryLiveStore };

export function liveStore(): LiveStore {
  if (supabaseConfigured() && process.env.LIVE_STORE !== "memory") return new SupabaseLiveStore();
  return (globalScope.__liveMemoryStore ??= new MemoryLiveStore());
}
