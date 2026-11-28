"use client";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import type { CarPace as CarPaceData } from "@/lib/season/car-pace";

/** Every team's gap in every round, and its typical gap. */
export function PaceTable({ pace }: { pace: CarPaceData }) {
  return (
    <ChartTable summary="Gap to the fastest car by round, as a table" label="Gap to the fastest car by round">
      <table className="timing">
        <thead>
          <tr>
            <th scope="col" className="left">Team</th>
            {pace.rounds.map((round) => <th key={round.round} scope="col" title={round.label}>R{round.round}</th>)}
            <th scope="col">Typical</th>
          </tr>
        </thead>
        <tbody>
          {pace.teams.map((team) => (
            <tr key={team.team}>
              <th scope="row" className="left">{team.team}</th>
              {team.gaps.map((gap, index) => <td key={index} className="num">{gap === null ? "–" : gap === 0 ? "0" : gap.toFixed(2)}</td>)}
              <td className="num strong">{team.median === null ? "–" : team.median.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartTable>
  );
}
