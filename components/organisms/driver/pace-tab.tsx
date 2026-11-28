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
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  const colour = (driver: number) => view.drivers[driver]?.colour ?? "var(--muted)";
  const lastLap = lastLapOf(series);

  if (!main.laps.length) return <p className="note">No completed laps yet.</p>;

  return (
    <TabBody>
      <div className="split">
        <Legend>
          {series.map((driverSeries, index) => <LegendLine key={driverSeries.driver} colour={colour(driverSeries.driver)} dashed={index > 0}>{code(driverSeries.driver)}</LegendLine>)}
          <span>
            <svg width="12" height="12"><path d="M6 2 L10 10 L2 10 Z" fill="none" stroke="var(--muted)" strokeWidth="1.5" /></svg>
            Off the scale (stop, safety car)
          </span>
        </Legend>
        <LabelledSelect label="Compare with" value={rival?.driver ?? ""} onChange={(value) => onRival(Number(value))}>
          {rivals.map((rival) => <option key={rival} value={rival}>{code(rival)} · {view.drivers[rival]?.name ?? ""}</option>)}
        </LabelledSelect>
      </div>

      <LapTimeChart series={series} view={view} />
      <TabColumns>
        {series.map((driverSeries) => (
          <InsetCard key={driverSeries.driver} title={<>{code(driverSeries.driver)} stints</>}>
            <MiniTable caption={`${code(driverSeries.driver)} stints`}>
              <thead>
                <tr>
                  <th scope="col" className="left">Tyres</th>
                  <th scope="col">Laps</th>
                  <th scope="col">Typical lap</th>
                  <th scope="col">Trend</th>
                </tr>
              </thead>
              <tbody>
                {driverSeries.stints.map((st) => (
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
              {series.map((driverSeries) => <th key={driverSeries.driver} scope="col">{code(driverSeries.driver)}</th>)}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: lastLap }, (_, index) => index + 1).map((lap) => (
              <tr key={lap}>
                <th scope="row" className="left">{lap}</th>
                {series.map((driverSeries) => {
                  const paceLap = driverSeries.laps.find((candidate) => candidate.lap === lap);
                  return <td key={driverSeries.driver} className="num">{paceLap ? `${formatLapTime(paceLap.time)} ${compoundName(paceLap.compound).charAt(0)}${STATUS[paceLap.status] ? ` (${STATUS[paceLap.status]})` : ""}${paceLap.deleted ? " deleted" : ""}` : "–"}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ChartTable>
    </TabBody>
  );
}
