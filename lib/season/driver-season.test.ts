import { describe, expect, it } from "vitest";
import type { Driver, SessionResult } from "@/lib/openf1/types";
import { fixture, raceControl } from "@/test/fixtures";
import { qualifyingFixture, raceFixture } from "@/test/season-fixtures";
import { driverSeasons } from "./driver-season";
import { driverHref, teamHref, teamSlug } from "./links";
import { stewardsDigest, type StewardsDigest } from "./stewards";

const stewardsOf = (slug: string, kind: StewardsDigest["kind"]) =>
  stewardsDigest(fixture<{ session_key: number }>(slug, "session"), kind, fixture<Driver[]>(slug, "drivers"), fixture<SessionResult[]>(slug, "session_result"), raceControl(slug));

describe("a driver's season", () => {
  const seasons = driverSeasons([
    { round: 1, label: "Madring", qualifying: qualifyingFixture("2026-madrid-qualifying"), race: raceFixture("2026-madrid-race"), qualifyingStewards: stewardsOf("2026-madrid-qualifying", "qualifying"), raceStewards: stewardsOf("2026-madrid-race", "race") },
    { round: 2, label: "Interlagos", qualifying: qualifyingFixture("2026-sao-paulo-qualifying"), race: raceFixture("2026-sao-paulo-race"), qualifyingStewards: stewardsOf("2026-sao-paulo-qualifying", "qualifying"), raceStewards: stewardsOf("2026-sao-paulo-race", "race") },
  ]);

  it("puts each weekend together: qualifying, grid, finish, lap 1, passes and the stewards", () => {
    const norris = seasons.find((season) => season.code === "NOR")!;
    expect(norris).toMatchObject({ number: 1, name: "Lando Norris", team: "McLaren", teams: ["McLaren"] });
    expect(norris.rounds[0]).toMatchObject({ round: 1, label: "Madring", qualifying: 1, grid: 1, finish: 3, status: "finished" });
    const sainz = seasons.find((season) => season.code === "SAI")!;
    expect(sainz.rounds[0].penalties).toEqual(["5 SECOND TIME PENALTY"]);
    const hamilton = seasons.find((season) => season.code === "HAM")!;
    expect(hamilton.rounds[0]).toMatchObject({ status: "retired", finish: null });
    expect(hamilton.rounds[0].deletedLaps).toBe(3);
  });

  it("lists drivers in car number order", () => {
    const numbers = seasons.map((season) => season.number);
    expect(numbers).toEqual([...numbers].sort((first, second) => first - second));
  });
});

describe("season page addresses", () => {
  it("makes team and driver addresses", () => {
    expect(teamSlug("Red Bull Racing")).toBe("red-bull-racing");
    expect(teamSlug("Haas F1 Team")).toBe("haas-f1-team");
    expect(teamSlug("Kick Sauber")).toBe("kick-sauber");
    expect(driverHref(2026, 1)).toBe("/season/2026/driver/1");
    expect(teamHref(2026, "Aston Martin")).toBe("/season/2026/team/aston-martin");
  });
});
