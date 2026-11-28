import type { Driver, RaceControl, SessionResult } from "@/lib/openf1/types";
import { carsNamed } from "@/lib/driver/summary";
import { deletedLaps } from "@/lib/timing/qualifying";

/**
 * The stewards' record: what race control said about each driver, counted once per thing rather
 * than once per message. One incident is several messages ("noted", "under investigation", the
 * decision, "penalty served"), one deleted lap can be announced twice (once per corner), and an
 * "UPDATE:" can change the cars an incident involves; so:
 *  - an incident is counted once per car, keyed by the clock time race control stamps it with (or,
 *    without one, its description), with its outcome: cleared ("no further action/investigation"),
 *    penalised (a decision naming the car at the same time), or no decision shown (yet);
 *  - a penalty is the decision itself ("5 SECOND TIME PENALTY", "REPRIMAND (DRIVING)"), never the
 *    "PENALTY SERVED" message that follows it;
 *  - a warning is a black and white flag;
 *  - deleted laps are counted once per lap.
 */
export type StewardsEntry = {
  number: number;
  code: string;
  team: string;
  colour: string;
  incidents: number;
  cleared: number;
  penalised: number;
  /** The decisions, as race control words them, in order. */
  penalties: string[];
  warnings: number;
  deletedLaps: number;
};

export type StewardsDigest = { version: 1; sessionKey: number; kind: "qualifying" | "race"; drivers: StewardsEntry[] };

const STEWARDS = /^FIA STEWARDS:\s*/;
const UPDATE = /^UPDATE:\s*/;
/** "(15:23:41)", also as written with a slip: "(15:12::25)". */
const CLOCK = /\((\d{1,2}):+(\d{2}):+(\d{2})\)\s*$/;
const DECISION = /^(?!PENALTY SERVED)(.*?\b(?:PENALTY|REPRIMAND|DISQUALIFIED|DISQUALIFICATION|DRIVE THROUGH|STOP AND GO)\b.*?) FOR CARS? \d/;
const INCIDENT = /INCIDENT INVOLVING CARS? /;
const CLEARED = /REVIEWED NO FURTHER (?:ACTION|INVESTIGATION)|NO FURTHER (?:ACTION|INVESTIGATION)/;
const WARNING = /^BLACK AND WHITE FLAG FOR CAR /;

/** What identifies an incident across its messages: its clock stamp, or else its wording without the parts that change. */
export function incidentKey(message: string): string {
  const clock = CLOCK.exec(message);
  if (clock) return `${clock[1].padStart(2, "0")}:${clock[2]}:${clock[3]}`;
  return message
    .replace(STEWARDS, "")
    .replace(UPDATE, "")
    .replace(/INCIDENT INVOLVING CARS? .*?(?= NOTED| UNDER INVESTIGATION| REVIEWED|$)/, "INCIDENT")
    .replace(/ (NOTED|UNDER INVESTIGATION|REVIEWED NO FURTHER (?:ACTION|INVESTIGATION))/, "")
    .trim();
}

/** A decision's words, without the cars and the reason: "5 SECOND TIME PENALTY". Null if the message isn't a decision. */
export function penaltyDecision(message: string): string | null {
  const decision = DECISION.exec(message.replace(STEWARDS, ""));
  return decision ? decision[1].trim() : null;
}

export function stewardsDigest(session: { session_key: number }, kind: StewardsDigest["kind"], drivers: Driver[], results: SessionResult[], raceControl: RaceControl[]): StewardsDigest {
  const byNumber = new Map(drivers.map((driver) => [driver.driver_number, driver]));
  const incidents = new Map<number, Map<string, "open" | "cleared" | "penalised">>();
  const penalties = new Map<number, string[]>();
  const warnings = new Map<number, number>();
  const outcome = (car: number, key: string, next: "open" | "cleared" | "penalised") => {
    const mine = incidents.get(car) ?? new Map();
    incidents.set(car, mine);
    const now = mine.get(key);
    // A penalty stands over anything; "cleared" over a bare note.
    if (now === "penalised" || (now === "cleared" && next === "open")) return;
    mine.set(key, next);
  };
  for (const row of raceControl) {
    const message = row.message;
    if (WARNING.test(message)) {
      for (const car of carsNamed(row)) warnings.set(car, (warnings.get(car) ?? 0) + 1);
      continue;
    }
    const decision = penaltyDecision(message);
    if (decision) {
      for (const car of carsNamed(row)) {
        penalties.set(car, [...(penalties.get(car) ?? []), decision]);
        if (CLOCK.test(message)) outcome(car, incidentKey(message), "penalised");
      }
      continue;
    }
    if (!INCIDENT.test(message)) continue;
    for (const car of carsNamed(row)) outcome(car, incidentKey(message), CLEARED.test(message) ? "cleared" : "open");
  }
  // Once per lap: by lap number, or by the time quoted where there's no number.
  const deleted = new Map<number, Set<string>>();
  for (const lap of deletedLaps(raceControl)) deleted.set(lap.driver, (deleted.get(lap.driver) ?? new Set()).add(lap.lapNumber !== null ? `lap ${lap.lapNumber}` : `time ${lap.time}`));
  return {
    version: 1,
    sessionKey: session.session_key,
    kind,
    drivers: results
      .filter((result) => byNumber.get(result.driver_number)?.team_name)
      .map((result) => {
        const driver = byNumber.get(result.driver_number)!;
        const mine = [...(incidents.get(result.driver_number)?.values() ?? [])];
        return {
          number: result.driver_number,
          code: driver.name_acronym,
          team: driver.team_name!,
          colour: driver.team_colour ? `#${driver.team_colour}` : "#9AA3B2",
          incidents: mine.length,
          cleared: mine.filter((state) => state === "cleared").length,
          penalised: mine.filter((state) => state === "penalised").length,
          penalties: penalties.get(result.driver_number) ?? [],
          warnings: warnings.get(result.driver_number) ?? 0,
          deletedLaps: deleted.get(result.driver_number)?.size ?? 0,
        };
      }),
  };
}

/** A season's stewards' record per driver and per team. */
export type StewardsPenalty = { round: number; label: string; kind: StewardsDigest["kind"]; code: string; decision: string };
export type StewardsTotals = { incidents: number; cleared: number; penalised: number; penalties: number; warnings: number; deletedLaps: { qualifying: number; race: number } };
export type DriverStewards = { number: number; code: string; team: string; colour: string } & StewardsTotals;
export type TeamStewards = { team: string; colour: string } & StewardsTotals;
export type Stewards = { drivers: DriverStewards[]; teams: TeamStewards[]; penalties: StewardsPenalty[] };

export type StewardsInput = { round: number; label: string; qualifying: StewardsDigest | null; race: StewardsDigest | null };

const emptyTotals = (): StewardsTotals => ({ incidents: 0, cleared: 0, penalised: 0, penalties: 0, warnings: 0, deletedLaps: { qualifying: 0, race: 0 } });

function addEntry(totals: StewardsTotals, entry: StewardsEntry, kind: StewardsDigest["kind"]) {
  totals.incidents += entry.incidents;
  totals.cleared += entry.cleared;
  totals.penalised += entry.penalised;
  totals.penalties += entry.penalties.length;
  totals.warnings += entry.warnings;
  totals.deletedLaps[kind] += entry.deletedLaps;
}

/** Most penalties first, then most deleted laps, then most incidents. */
const severity = (first: StewardsTotals, second: StewardsTotals) =>
  second.penalties - first.penalties ||
  second.deletedLaps.qualifying + second.deletedLaps.race - (first.deletedLaps.qualifying + first.deletedLaps.race) ||
  second.incidents - first.incidents;

export function stewards(rounds: StewardsInput[]): Stewards {
  const drivers = new Map<number, DriverStewards>();
  const teams = new Map<string, TeamStewards>();
  const penalties: StewardsPenalty[] = [];
  for (const { round, label, qualifying, race } of rounds) {
    for (const digest of [qualifying, race]) {
      if (!digest) continue;
      for (const entry of digest.drivers) {
        const driver = drivers.get(entry.number) ?? { number: entry.number, code: entry.code, team: entry.team, colour: entry.colour, ...emptyTotals() };
        Object.assign(driver, { code: entry.code, team: entry.team, colour: entry.colour });
        drivers.set(entry.number, driver);
        addEntry(driver, entry, digest.kind);
        const team = teams.get(entry.team) ?? { team: entry.team, colour: entry.colour, ...emptyTotals() };
        teams.set(entry.team, team);
        addEntry(team, entry, digest.kind);
        for (const decision of entry.penalties) penalties.push({ round, label, kind: digest.kind, code: entry.code, decision });
      }
    }
  }
  return {
    drivers: [...drivers.values()].sort((first, second) => severity(first, second) || first.code.localeCompare(second.code)),
    teams: [...teams.values()].sort((first, second) => severity(first, second) || first.team.localeCompare(second.team)),
    // By round, qualifying before the race, then by driver.
    penalties: penalties.sort((first, second) => first.round - second.round || (first.kind === second.kind ? 0 : first.kind === "qualifying" ? -1 : 1) || first.code.localeCompare(second.code)),
  };
}
