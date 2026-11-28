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
