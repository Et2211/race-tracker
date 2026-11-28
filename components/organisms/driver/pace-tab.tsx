"use client";

import type { StaticView } from "@/lib/dashboard/snapshot";
import { formatLapTime } from "@/lib/timing/format";
import { compoundColour, compoundName } from "@/lib/driver/tyres";
import { PACE_STATUS as STATUS, trendText } from "@/lib/driver/words";
import { Swatch } from "@/components/atoms/swatch";
import { ChartTable } from "@/components/molecules/chart/chart-table";
import { InsetCard } from "@/components/molecules/inset-card";
import { LabelledSelect } from "@/components/molecules/labelled-select";
import { Legend } from "@/components/molecules/legend";
import { LegendLine } from "@/components/molecules/legend-line";
import { MiniTable } from "@/components/molecules/mini-table";
import { lastLapOf, LapTimeChart, type PaceSeries } from "./lap-time-chart";
import { TabBody } from "./tab-layout";
import { TabColumns } from "./tab-columns";

export type { PaceSeries };

/** Race pace: the driver's lap times against a rival's, each stint's typical lap and trend, and every lap as a table. */
export function PaceTab({ main, rival, rivals, onRival, view }: { main: PaceSeries; rival: PaceSeries | null; rivals: number[]; onRival: (driver: number) => void; view: StaticView }) {
  const series = rival ? [main, rival] : [main];
  const code = (n: number) => view.drivers[n]?.code ?? `#${n}`;
  const colour = (n: number) => view.drivers[n]?.colour ?? "var(--muted)";
  const lastLap = lastLapOf(series);

  if (!main.laps.length) return <p className="note">No completed laps yet.</p>;

  return (
    <TabBody>
      <div className="split">
        <Legend>
          {series.map((s, i) => <LegendLine key={s.driver} colour={colour(s.driver)} dashed={i > 0}>{code(s.driver)}</LegendLine>)}
          <span>
            <svg width="12" height="12"><path d="M6 2 L10 10 L2 10 Z" fill="none" stroke="var(--muted)" strokeWidth="1.5" /></svg>
            Off the scale (stop, safety car)
          </span>
        </Legend>
        <LabelledSelect label="Compare with" value={rival?.driver ?? ""} onChange={(v) => onRival(Number(v))}>
          {rivals.map((d) => <option key={d} value={d}>{code(d)} · {view.drivers[d]?.name ?? ""}</option>)}
        </LabelledSelect>
      </div>

      <LapTimeChart series={series} view={view} />
      <TabColumns>
        {series.map((s) => (
          <InsetCard key={s.driver} title={<>{code(s.driver)} stints</>}>
            <MiniTable caption={`${code(s.driver)} stints`}>
              <thead>
                <tr>
                  <th scope="col" className="left">Tyres</th>
                  <th scope="col">Laps</th>
                  <th scope="col">Typical lap</th>
                  <th scope="col">Trend</th>
                </tr>
              </thead>
              <tbody>
                {s.stints.map((st) => (
                  <tr key={st.stint}>
                    <th scope="row" className="left">
                      <Swatch colour={compoundColour(st.compound)} /> {compoundName(st.compound)}
                    </th>
                    <td className="num">{st.fromLap}–{st.toLap}</td>
                    <td className="num">{st.median !== null ? formatLapTime(st.median) : "–"}</td>
                    <td className="num">{trendText(st.trend)}</td>
                  </tr>
                ))}
              </tbody>
            </MiniTable>
          </InsetCard>
        ))}
      </TabColumns>
      <p className="note">
        Typical lap: the median of the stint&apos;s clean laps. Trend: how much the clean laps changed per lap of tyre age, from a straight-line fit, shown once a stint has five clean laps; + means slower, − quicker. It is not tyre wear on its own: cars also get lighter as fuel burns and the track rubbers in, which makes laps quicker, so a stint that gets quicker can still be wearing its tyres.
      </p>

      <ChartTable summary="Lap times as a table" label="Lap times">
        <table className="timing">
          <thead>
            <tr>
              <th scope="col" className="left">Lap</th>
              {series.map((s) => <th key={s.driver} scope="col">{code(s.driver)}</th>)}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: lastLap }, (_, i) => i + 1).map((lap) => (
              <tr key={lap}>
                <th scope="row" className="left">{lap}</th>
                {series.map((s) => {
                  const l = s.laps.find((p) => p.lap === lap);
                  return <td key={s.driver} className="num">{l ? `${formatLapTime(l.time)} ${compoundName(l.compound).charAt(0)}${STATUS[l.status] ? ` (${STATUS[l.status]})` : ""}${l.deleted ? " deleted" : ""}` : "–"}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ChartTable>
    </TabBody>
  );
}
