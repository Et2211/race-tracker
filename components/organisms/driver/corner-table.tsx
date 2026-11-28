import type { CornerRow } from "@/lib/driver/corners";
import type { LapOption } from "@/lib/driver/lap-compare";
import { brakeDistance, signedSeconds, speedText } from "@/lib/driver/words";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./corner-table.module.css";

/** Each corner: braking point, slowest and exit speed for both laps, and the time gained. */
export function CornerTable({ rows, a, b, nameA, nameB, code }: { rows: CornerRow[]; a: LapOption; b: LapOption; nameA: string; nameB: string; code: (driver: number) => string }) {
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
            <th scope="col" rowSpan={2}>{code(a.driver)} gained</th>
          </tr>
          <tr>
            {[0, 1, 2].flatMap((i) => [<th key={`a${i}`} scope="col">{code(a.driver)}</th>, <th key={`b${i}`} scope="col">{code(b.driver)}</th>])}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.corner.label}>
              <th scope="row" className="left">{r.corner.label}</th>
              <td className="num">{brakeDistance(r.a.brakeBefore)}</td>
              <td className="num">{brakeDistance(r.b?.brakeBefore ?? null)}</td>
              <td className="num">{speedText(r.a.slowest)}</td>
              <td className="num">{speedText(r.b?.slowest ?? null)}</td>
              <td className="num">{speedText(r.a.exit)}</td>
              <td className="num">{speedText(r.b?.exit ?? null)}</td>
              <td className={`num ${r.gain !== null && Math.abs(r.gain) >= 0.05 ? "strong" : ""}`}>{r.gain === null ? "–" : signedSeconds(r.gain)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
