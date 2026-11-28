import type { LapOption } from "@/lib/driver/lap-compare";
import { topAndMinSpeed } from "@/lib/driver/lap-compare";
import type { LapTrace } from "@/lib/driver/lap-trace";
import { difference as diff } from "@/lib/driver/words";
import { formatLapTime, formatSector } from "@/lib/timing/format";
import { MiniTable } from "@/components/molecules/mini-table";
import { ScrollRegion } from "@/components/molecules/scroll-region";

/** Two laps side by side: lap and sector times, top speed and slowest point, and the differences. */
export function LapSectorTable({ a, b, ta, tb, nameA, nameB }: { a: LapOption; b: LapOption; ta: LapTrace | null; tb: LapTrace | null; nameA: string; nameB: string }) {
  const speeds = { a: ta ? topAndMinSpeed(ta) : null, b: tb ? topAndMinSpeed(tb) : null };
  return (
    <ScrollRegion label="Lap comparison by sector" inset>
      <MiniTable caption="Lap comparison by sector">
        <thead>
          <tr>
            <th scope="col" className="left"><span className="sr-only">Measure</span></th>
            <th scope="col">{nameA}</th>
            <th scope="col">{nameB}</th>
            <th scope="col">Difference</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className="left">Lap</th>
            <td className="num">{formatLapTime(a.time)}</td>
            <td className="num">{formatLapTime(b.time)}</td>
            <td className="num">{diff(a.time, b.time, (n) => `${n.toFixed(3)} s`)}</td>
          </tr>
          {[0, 1, 2].map((i) => (
            <tr key={i}>
              <th scope="row" className="left">Sector {i + 1}</th>
              <td className="num">{formatSector(a.sectors[i])}</td>
              <td className="num">{formatSector(b.sectors[i])}</td>
              <td className="num">{diff(a.sectors[i], b.sectors[i], (n) => `${n.toFixed(3)} s`)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="left">Top speed</th>
            <td className="num">{speeds.a ? `${speeds.a.top} km/h` : "–"}</td>
            <td className="num">{speeds.b ? `${speeds.b.top} km/h` : "–"}</td>
            <td className="num">{diff(speeds.a?.top ?? null, speeds.b?.top ?? null, (n) => `${n} km/h`)}</td>
          </tr>
          <tr>
            <th scope="row" className="left">Slowest point</th>
            <td className="num">{speeds.a ? `${speeds.a.min} km/h` : "–"}</td>
            <td className="num">{speeds.b ? `${speeds.b.min} km/h` : "–"}</td>
            <td className="num">{diff(speeds.a?.min ?? null, speeds.b?.min ?? null, (n) => `${n} km/h`)}</td>
          </tr>
        </tbody>
      </MiniTable>
      <p className="note" style={{ marginTop: 6 }}>Differences are {nameA} minus {nameB}: a minus time means {nameA} was quicker.</p>
    </ScrollRegion>
  );
}
