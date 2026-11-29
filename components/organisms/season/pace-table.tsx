"use client";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import type { PaceRound } from "@/lib/season/car-pace";
import type { PaceSeries } from "@/lib/season/pace-series";

/** Every team's (or driver's) gap in every round, and its typical gap. */
export function PaceTable({ lines, rounds, heading, summary = "Gap to the fastest car by round, as a table", label = "Gap to the fastest car by round" }: { lines: PaceSeries[]; rounds: PaceRound[]; /** "Team", "Driver". */ heading: string; summary?: string; label?: string }) {
  return (
    <ChartTable summary={summary} label={label}>
      <table className="timing">
        <thead>
          <tr>
            <th scope="col" className="left">{heading}</th>
            {rounds.map((round) => <th key={round.round} scope="col" title={round.label}>R{round.round}</th>)}
            <th scope="col">Typical</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.id}>
              <th scope="row" className="left">{line.label}</th>
              {line.values.map((gap, index) => <td key={index} className="num">{gap === null ? "–" : gap === 0 ? "0" : gap.toFixed(2)}</td>)}
              <td className="num strong">{line.median === null ? "–" : line.median.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartTable>
  );
}
