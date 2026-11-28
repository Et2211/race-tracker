import type { PitRow, PositionRow } from "@/lib/openf1/types";

/**
 * Who passed whom, from the position feed. Each position row is one car's new place; rows for
 * the same change arrive within a second of each other, so they are grouped and the order before
 * and after each group compared: car A passed car B if A was behind B before and ahead after.
 * This reproduces OpenF1's own `overtakes` endpoint (checked on the 2026 Spanish GP: the same
 * 123 passes), which also counts places changed through pit stops and retirements; here each pass
 * is labelled with why it happened, so the driver summary can tell racing from strategy. Passing a
 * car that is retiring can only be told once the car has visibly stopped, which depends on the
 * replay time; `labelRetirements` does that.
 */
export type Pass = {
  t: number;
  /** The car that gained the place. */
  by: number;
  /** The car that lost it. */
  of: number;
  /** The gaining car's position after the pass. */
  position: number;
  /**
   * "track": a pass on track. "pit": either car was in the pit lane, or had left it under a
   * minute earlier. "retirement": the car passed was retiring (see `labelRetirements`).
   */
  kind: "track" | "pit" | "retirement";
};

/** Rows this close together belong to one change of order. */
const GROUP_MS = 1000;
/** A pass this soon after a car left the pit lane counts as part of the stop. */
const AFTER_PIT_MS = 60_000;
/** Pit rows are stamped while the car is in the lane; allow for the entry before that. */
const BEFORE_PIT_MS = 45_000;

export function passes(positions: PositionRow[], pits: PitRow[], start: number): Pass[] {
  const inPit = (driver: number, time: number) =>
    pits.some((pit) => {
      if (pit.driver_number !== driver) return false;
      const at = Date.parse(pit.date);
      return time >= at - BEFORE_PIT_MS && time <= at + (pit.lane_duration ?? 30) * 1000 + AFTER_PIT_MS;
    });

  const order = new Map<number, number>();
  const out: Pass[] = [];
  let index = 0;
  while (index < positions.length) {
    const groupStart = Date.parse(positions[index].date);
    const before = new Map(order);
    let end = index;
    while (end < positions.length && Date.parse(positions[end].date) - groupStart <= GROUP_MS) {
      order.set(positions[end].driver_number, positions[end].position);
      end++;
    }
    const time = Date.parse(positions[end - 1].date);
    if (time >= start) {
      const moved = positions.slice(index, end).map((position) => position.driver_number);
      for (const mover of new Set(moved)) {
        const a0 = before.get(mover);
        const a1 = order.get(mover)!;
        if (a0 === undefined || a1 >= a0) continue;
        for (const [other, b1] of order) {
          const b0 = before.get(other);
          if (other === mover || b0 === undefined || !(a0 > b0 && a1 < b1)) continue;
          const kind = inPit(mover, time) || inPit(other, time) ? "pit" : "track";
          out.push({ t: time, by: mover, of: other, position: a1, kind });
        }
      }
    }
    index = end;
  }
  return out;
}

/** A car going slower than this when passed on its final lap was limping, not racing. */
const CRAWL_KMH = 100;

/**
 * Relabel passes of a retiring car, as far as can be seen at replay time `t`: the passed car did
 * not finish, the pass came on its final lap while it was crawling, and by `t` it has stopped for
 * good (the map's rule: still for 15 s). Until then the pass stays a pass on track, so a replay
 * doesn't give a retirement away early; a genuine pass earlier on that lap stays one. Live, with no
 * results yet, nothing is relabelled, just as the map keeps the car drawn.
 */
export function labelRetirements(all: Pass[], time: number, retired: { finalLapStart: (driver: number) => number | undefined; stoppedBy: (driver: number, t: number) => boolean; speedAt: (driver: number, at: number) => number | null }): Pass[] {
  return all.map((pass) => {
    if (pass.kind !== "track") return pass;
    const from = retired.finalLapStart(pass.of);
    if (from === undefined || pass.t < from || !retired.stoppedBy(pass.of, time)) return pass;
    const speed = retired.speedAt(pass.of, pass.t);
    return speed !== null && speed < CRAWL_KMH ? { ...pass, kind: "retirement" } : pass;
  });
}
