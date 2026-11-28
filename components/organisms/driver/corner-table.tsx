import type { CornerRow } from "@/lib/driver/corners";
import type { LapOption } from "@/lib/driver/lap-compare";
import { brakeDistance, signedSeconds, speedText } from "@/lib/driver/words";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./corner-table.module.css";

/** Each corner: braking point, slowest and exit speed for both laps, and the time gained. */
export function CornerTable({ rows, lapA, lapB, nameA, nameB, code }: { rows: CornerRow[]; lapA: LapOption; lapB: LapOption; nameA: string; nameB: string; code: (driver: number) => string }) {
  return (
    <ScrollRegion label="Corner by corner">
      <table className={`timing ${styles.corners}`}>
        <caption className="sr-only">Corner by corner, {nameA} against {nameB}</caption>
        <thead>
          <tr>
            <th scope="col" className="left" rowSpan={2}>Corner</th>
            <th scope="colgroup" colSpan={2}>Braking before</th>
            <th scope="colgroup" colSpan={2}>Slowest, km/h</th>
            <th scope="colgroup" colSpan={2}>Exit, km/h</th>
            <th scope="col" rowSpan={2}>{code(lapA.driver)} gained</th>
          </tr>
          <tr>
            {[0, 1, 2].flatMap((column) => [<th key={`a${column}`} scope="col">{code(lapA.driver)}</th>, <th key={`b${column}`} scope="col">{code(lapB.driver)}</th>])}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.corner.label}>
              <th scope="row" className="left">{row.corner.label}</th>
              <td className="num">{brakeDistance(row.a.brakeBefore)}</td>
              <td className="num">{brakeDistance(row.b?.brakeBefore ?? null)}</td>
              <td className="num">{speedText(row.a.slowest)}</td>
              <td className="num">{speedText(row.b?.slowest ?? null)}</td>
              <td className="num">{speedText(row.a.exit)}</td>
              <td className="num">{speedText(row.b?.exit ?? null)}</td>
              <td className={`num ${row.gain !== null && Math.abs(row.gain) >= 0.05 ? "strong" : ""}`}>{row.gain === null ? "–" : signedSeconds(row.gain)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
