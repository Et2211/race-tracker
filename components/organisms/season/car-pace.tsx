"use client";

import { useState } from "react";
import type { CarPace as CarPaceData } from "@/lib/season/car-pace";
import { PaceRanking } from "./pace-ranking";
import { TeamPacePanel } from "./team-pace-panel";
import styles from "./car-pace.module.css";
import { TeamPaceDialog } from "./team-pace-dialog";
import { PaceTable } from "./pace-table";
import { PaceCompare } from "./pace-compare";
import { teamSeries } from "@/lib/season/pace-series";

/** Car pace through a season: the ranking, teams compared on one chart, a small chart per team (any of them opens larger), and the numbers as a table. */
export function CarPace({ pace, year }: { pace: CarPaceData; year: number }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const stored = pace.rounds.filter((round) => round.fastest !== null).length;
  const open = pace.teams.find((team) => team.team === expanded) ?? null;
  const lines = pace.teams.map(teamSeries);
  if (stored < 2) return <p className="note">The car pace charts start once two qualifying sessions of {year} are stored.</p>;
  return (
    <>
      <PaceRanking lines={lines} label="Typical gap to the fastest car, fastest team first" />
      <PaceCompare lines={lines} rounds={pace.rounds} ceiling={pace.ceiling} noun="teams" />
      <div className={styles.grid}>
        {pace.teams.map((team) => <TeamPacePanel key={team.team} team={team} pace={pace} onExpand={() => setExpanded(team.team)} />)}
      </div>
      {open && <TeamPaceDialog team={open} pace={pace} onClose={() => setExpanded(null)} />}
      <PaceTable lines={lines} rounds={pace.rounds} heading="Team" />
    </>
  );
}
