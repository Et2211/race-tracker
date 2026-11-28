import type { Lap } from "@/lib/openf1/types";

/**
 * The gaps around a driver lap by lap, measured at the line: when they finished lap N, how long
 * before them the car directly ahead on the same lap had crossed, how long after them the car
 * directly behind on the same lap crossed, and how far back the leader was. This is the gap at
 * the line that the timing screens show, and the same measure "Worth watching" uses. Lapped cars
 * are on a different lap and so never count as the car ahead or behind.
 *
 * Only crossings up to `t` are used, so the car behind on the latest lap appears once it has
 * crossed too.
 */
export type GapLap = {
  lap: number;
  /** When the driver crossed the line to finish this lap. */
  t: number;
  /** Place among the cars that finished this lap, in crossing order. */
  position: number;
  ahead: { driver: number; gap: number } | null;
  behind: { driver: number; gap: number } | null;
  /** Seconds behind the first car to finish this lap; 0 for the leader. */
  toLeader: number;
};

/** When each car finished each lap: the lap's start plus its time, else the next lap's start. */
export function lineCrossings(laps: Lap[]): Map<number, { driver: number; t: number }[]> {
  const starts = new Map<string, number>();
  for (const lap of laps) if (lap.date_start) starts.set(`${lap.driver_number}:${lap.lap_number}`, Date.parse(lap.date_start));
  const out = new Map<number, { driver: number; t: number }[]>();
  for (const lap of laps) {
    const start = starts.get(`${lap.driver_number}:${lap.lap_number}`);
    const end = start !== undefined && lap.lap_duration !== null ? start + lap.lap_duration * 1000 : starts.get(`${lap.driver_number}:${lap.lap_number + 1}`);
    if (end === undefined) continue;
    let list = out.get(lap.lap_number);
    if (!list) out.set(lap.lap_number, (list = []));
    list.push({ driver: lap.driver_number, t: end });
  }
  for (const list of out.values()) list.sort((first, second) => first.t - second.t);
  return out;
}

export function gapStory(crossings: Map<number, { driver: number; t: number }[]>, driver: number, time: number): GapLap[] {
  const out: GapLap[] = [];
  for (const [lap, all] of [...crossings.entries()].sort((first, second) => first[0] - second[0])) {
    const list = all.filter((crossing) => crossing.t <= time);
    const index = list.findIndex((crossing) => crossing.driver === driver);
    if (index < 0) continue;
    const me = list[index];
    out.push({
      lap,
      t: me.t,
      position: index + 1,
      ahead: index > 0 ? { driver: list[index - 1].driver, gap: (me.t - list[index - 1].t) / 1000 } : null,
      behind: index < list.length - 1 ? { driver: list[index + 1].driver, gap: (list[index + 1].t - me.t) / 1000 } : null,
      toLeader: (me.t - list[0].t) / 1000,
    });
  }
  return out;
}
