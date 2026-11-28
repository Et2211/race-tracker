import { median, type QualifyingDigest } from "./car-pace";
import type { RaceDigest } from "./race-digest";

/**
 * Teammates against each other through a season: who out-qualified whom (and by how much, in the
 * last phase both reached), who finished ahead, and the gap in race pace on laps both were
 * racing on the same tyres. Pairings are found round by round from who drove for each team, so a mid-season driver
 * change is its own pairing rather than being merged into another.
 *
 * Gaps are signed from the first driver's side: positive means the first driver was quicker.
 */

/** Races need at least this many laps both drivers ran clean for a pace gap. */
export const MIN_SHARED_LAPS = 5;

export type DriverRef = { number: number; code: string };

export type QualifyingDuel = {
  round: number;
  label: string;
  /** The driver classified ahead; null when neither has a position. */
  ahead: number | null;
  /** The last phase both set a time in, and the gap there: seconds, and % of the quicker time. */
  phase: 1 | 2 | 3 | null;
  gap: number | null;
  gapPct: number | null;
};

export type RaceStatus = RaceDigest["drivers"][number]["status"];

export type RaceDuel = {
  round: number;
  label: string;
  /** The driver who finished ahead: the better position, or the only one to finish. Null when neither finished. */
  ahead: number | null;
  statuses: [RaceStatus, RaceStatus];
  /**
   * Median per-lap gap on laps both ran clean on the same compound (or where the compound isn't
   * known), seconds a lap; null with too few such laps. Same compound, because teammates on
   * different strategies can be seconds apart a lap for reasons that aren't pace.
   */
  paceGap: number | null;
  sharedLaps: number;
};

export type Pairing = {
  team: string;
  colour: string;
  /** Lower car number first. */
  drivers: [DriverRef, DriverRef];
  qualifying: QualifyingDuel[];
  race: RaceDuel[];
  /** Rounds each driver came out ahead: [first, second]. */
  score: { qualifying: [number, number]; race: [number, number] };
  /** Medians over the rounds with a gap. */
  qualifyingGap: number | null;
  qualifyingGapPct: number | null;
  paceGap: number | null;
};

export type HeadToHead = { pairings: Pairing[] };

export type HeadToHeadRound = { round: number; label: string; qualifying: QualifyingDigest | null; race: RaceDigest | null };

type Entry = { number: number; code: string; team: string; colour: string };

/** Each team that ran exactly two cars in a session, as a pair, lower number first. */
function pairsIn(drivers: Entry[]): [Entry, Entry][] {
  const byTeam = new Map<string, Entry[]>();
  for (const driver of drivers) byTeam.set(driver.team, [...(byTeam.get(driver.team) ?? []), driver]);
  return [...byTeam.values()].filter((entries) => entries.length === 2).map((entries) => [...entries].sort((first, second) => first.number - second.number) as [Entry, Entry]);
}

const pairKey = (pair: [Entry, Entry]) => `${pair[0].team}|${pair[0].number}|${pair[1].number}`;

export function qualifyingDuel(round: number, label: string, first: QualifyingDigest["drivers"][number], second: QualifyingDigest["drivers"][number]): QualifyingDuel {
  const ahead =
    first.position !== null && second.position !== null ? (first.position < second.position ? first.number : second.number) : first.position !== null ? first.number : second.position !== null ? second.number : null;
  let phase: 1 | 2 | 3 | null = null;
  for (const candidate of [3, 2, 1] as const) {
    if (first.phases[candidate - 1] !== null && second.phases[candidate - 1] !== null) {
      phase = candidate;
      break;
    }
  }
  if (phase === null) return { round, label, ahead, phase, gap: null, gapPct: null };
  const firstTime = first.phases[phase - 1]!;
  const secondTime = second.phases[phase - 1]!;
  const gap = secondTime - firstTime;
  return { round, label, ahead, phase, gap, gapPct: (gap / Math.min(firstTime, secondTime)) * 100 };
}

export function raceDuel(round: number, label: string, first: RaceDigest["drivers"][number], second: RaceDigest["drivers"][number]): RaceDuel {
  const ahead =
    first.position !== null && second.position !== null ? (first.position < second.position ? first.number : second.number) : first.position !== null ? first.number : second.position !== null ? second.number : null;
  const differences = Object.entries(first.clean).flatMap(([lap, mine]) => {
    const theirs = second.clean[Number(lap)];
    if (!theirs) return [];
    if (mine.compound !== null && theirs.compound !== null && mine.compound !== theirs.compound) return [];
    return [theirs.time - mine.time];
  });
  return {
    round,
    label,
    ahead,
    statuses: [first.status, second.status],
    paceGap: differences.length >= MIN_SHARED_LAPS ? median(differences) : null,
    sharedLaps: differences.length,
  };
}

export function headToHead(rounds: HeadToHeadRound[]): HeadToHead {
  const pairings = new Map<string, Pairing>();
  const pairingFor = (pair: [Entry, Entry]) => {
    const key = pairKey(pair);
    let pairing = pairings.get(key);
    if (!pairing) {
      pairing = {
        team: pair[0].team,
        colour: pair[0].colour,
        drivers: [{ number: pair[0].number, code: pair[0].code }, { number: pair[1].number, code: pair[1].code }],
        qualifying: [],
        race: [],
        score: { qualifying: [0, 0], race: [0, 0] },
        qualifyingGap: null,
        qualifyingGapPct: null,
        paceGap: null,
      };
      pairings.set(key, pairing);
    }
    return pairing;
  };
  for (const { round, label, qualifying, race } of rounds) {
    if (qualifying) {
      for (const pair of pairsIn(qualifying.drivers)) {
        const [first, second] = pair.map((entry) => qualifying.drivers.find((driver) => driver.number === entry.number)!);
        pairingFor(pair).qualifying.push(qualifyingDuel(round, label, first, second));
      }
    }
    if (race) {
      for (const pair of pairsIn(race.drivers)) {
        const [first, second] = pair.map((entry) => race.drivers.find((driver) => driver.number === entry.number)!);
        pairingFor(pair).race.push(raceDuel(round, label, first, second));
      }
    }
  }
  for (const pairing of pairings.values()) {
    const [first, second] = pairing.drivers.map((driver) => driver.number);
    const tally = (duels: { ahead: number | null }[]): [number, number] => [duels.filter((duel) => duel.ahead === first).length, duels.filter((duel) => duel.ahead === second).length];
    pairing.score = { qualifying: tally(pairing.qualifying), race: tally(pairing.race) };
    const present = (values: (number | null)[]) => values.filter((value): value is number => value !== null);
    pairing.qualifyingGap = median(present(pairing.qualifying.map((duel) => duel.gap)));
    pairing.qualifyingGapPct = median(present(pairing.qualifying.map((duel) => duel.gapPct)));
    pairing.paceGap = median(present(pairing.race.map((duel) => duel.paceGap)));
  }
  // The regular pairings first (most rounds together), then by team.
  const together = (pairing: Pairing) => new Set([...pairing.qualifying, ...pairing.race].map((duel) => duel.round)).size;
  return { pairings: [...pairings.values()].sort((first, second) => together(second) - together(first) || first.team.localeCompare(second.team)) };
}
