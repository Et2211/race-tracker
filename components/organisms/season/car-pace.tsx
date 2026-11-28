"use client";

import { useState } from "react";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import { Dialog } from "@/components/molecules/dialog";
import { TeamName } from "@/components/molecules/team-name";
import type { CarPace as CarPaceData, TeamPace } from "@/lib/season/car-pace";
import { LARGE, PaceChart } from "./pace-chart";
import { PaceRanking } from "./pace-ranking";
import { PaceLine, TeamPacePanel } from "./team-pace-panel";
import styles from "./car-pace.module.css";

/** Car pace through a season: the ranking, a small chart per team (any of them opens larger), and the numbers as a table. */
export function CarPace({ pace, year }: { pace: CarPaceData; year: number }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const stored = pace.rounds.filter((r) => r.fastest !== null).length;
  const open = pace.teams.find((t) => t.team === expanded) ?? null;
  if (stored < 2) return <p className="note">The car pace charts start once two qualifying sessions of {year} are stored.</p>;
  return (
    <>
      <PaceRanking pace={pace} />
      <div className={styles.grid}>
        {pace.teams.map((t) => <TeamPacePanel key={t.team} team={t} pace={pace} onExpand={() => setExpanded(t.team)} />)}
      </div>
      {open && <TeamPaceDialog team={open} pace={pace} onClose={() => setExpanded(null)} />}
      <PaceTable pace={pace} />
    </>
  );
}

/** A team's chart near full size. */
function TeamPaceDialog({ team, pace, onClose }: { team: TeamPace; pace: CarPaceData; onClose: () => void }) {
  return (
    <Dialog
      titleId="pace-dialog-title"
      titleClassName={styles.dialogTitle}
      title={<TeamName team={team.team} colour={team.colour} />}
      aside={<span className="muted num"><PaceLine team={team} /></span>}
      onClose={onClose}
    >
      <PaceChart team={team} pace={pace} frame={LARGE} />
    </Dialog>
  );
}

/** Every team's gap in every round, and its typical gap. */
function PaceTable({ pace }: { pace: CarPaceData }) {
  return (
    <ChartTable summary="Gap to the fastest car by round, as a table" label="Gap to the fastest car by round">
      <table className="timing">
        <thead>
          <tr>
            <th scope="col" className="left">Team</th>
            {pace.rounds.map((r) => <th key={r.round} scope="col" title={r.label}>R{r.round}</th>)}
            <th scope="col">Typical</th>
          </tr>
        </thead>
        <tbody>
          {pace.teams.map((t) => (
            <tr key={t.team}>
              <th scope="row" className="left">{t.team}</th>
              {t.gaps.map((g, i) => <td key={i} className="num">{g === null ? "–" : g === 0 ? "0" : g.toFixed(2)}</td>)}
              <td className="num strong">{t.median === null ? "–" : t.median.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartTable>
  );
}
