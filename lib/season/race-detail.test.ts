import { describe, expect, it } from "vitest";
import type { Driver, Lap, PitRow, SessionResult, Stint } from "@/lib/openf1/types";
import { fixture, raceControl } from "@/test/fixtures";
import { raceFixture } from "@/test/season-fixtures";
import { pitDigest } from "./pit-crews";
import { raceDetail } from "./race-detail";
import { raceView, raceViewHref } from "./race-views";
import { stewardsDigest } from "./stewards";
import { strategyDigest } from "./strategy";
import { undercutDigest } from "./undercut";

const slug = "2026-madrid-race";
const session = fixture<{ session_key: number }>(slug, "session");
const drivers = fixture<Driver[]>(slug, "drivers");
const results = fixture<SessionResult[]>(slug, "session_result");

describe("a race in detail (2026 Madrid)", () => {
  const detail = raceDetail({
    year: 2026,
    round: 14,
    label: "Madring",
    sessionKey: 11369,
    race: raceFixture(slug),
    strategy: strategyDigest(session, drivers, results, fixture<Stint[]>(slug, "stints")),
    pits: pitDigest(session, drivers, fixture<PitRow[]>(slug, "pit")),
    undercuts: undercutDigest(session, drivers, fixture<Lap[]>(slug, "laps"), fixture<PitRow[]>(slug, "pit"), raceControl(slug)),
    stewards: stewardsDigest(session, "race", drivers, results, raceControl(slug)),
  });

  it("has the strategy, wear, stops, battles, places and stewards", () => {
    expect(detail.strategy?.winner?.code).toBe("ANT");
    expect(detail.wear!.trends.length).toBeGreaterThan(0);
    expect(detail.stops).toHaveLength(fixture<PitRow[]>(slug, "pit").length);
    expect(detail.battles).toHaveLength(1);
    expect(detail.drivers!.length).toBe(results.length);
    expect(detail.stewards!.every((entry) => entry.incidents || entry.penalties.length || entry.warnings || entry.deletedLaps)).toBe(true);
  });

  it("orders stops by lap and measures each against the race's median pit lane time", () => {
    const laps = detail.stops!.map((stop) => stop.lap);
    expect(laps).toEqual([...laps].sort((first, second) => first - second));
    const withLane = detail.stops!.filter((stop) => stop.laneVsField !== null);
    expect(withLane.some((stop) => stop.laneVsField! < 0)).toBe(true);
    expect(withLane.some((stop) => stop.laneVsField! > 0)).toBe(true);
  });

  it("is null part by part where a digest isn't stored", () => {
    const bare = raceDetail({ year: 2026, round: 1, label: "X", sessionKey: 1, race: null, strategy: null, pits: null, undercuts: null, stewards: null });
    expect(bare).toMatchObject({ strategy: null, wear: null, stops: null, battles: null, drivers: null, stewards: null });
  });
});

describe("a race page's views", () => {
  it("reads ?view= and makes addresses", () => {
    expect(raceView("pits")).toBe("pits");
    expect(raceView(["wear", "pits"])).toBe("wear");
    expect(raceView("nonsense")).toBe("strategy");
    expect(raceView(undefined)).toBe("strategy");
    expect(raceViewHref(2026, 14, "strategy")).toBe("/season/2026/race/14");
    expect(raceViewHref(2026, 14, "undercuts")).toBe("/season/2026/race/14?view=undercuts");
  });
});
