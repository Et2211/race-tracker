"use client";

import { memo, useRef } from "react";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { useRowFlip } from "@/lib/hooks/use-row-flip";
import { DriverCell, type Select } from "@/components/molecules/driver-cell";
import { SectorTime } from "@/components/molecules/sector-time";
import { TyreMark } from "@/components/atoms/tyre-mark";
import type { CurrentTyre } from "@/lib/dashboard/current-tyres";
import type { Snapshot } from "@/lib/dashboard/model";
import type { RaceRow } from "@/lib/timing/race";
import { formatGap } from "@/lib/timing/gap";
import { formatLapTime } from "@/lib/timing/format";
import styles from "./race-table.module.css";

/** The race order: tyres, gaps, last-lap sectors and lap time, with cars involved in a flag tagged. Rows slide as the order changes. */
export const RaceTable = memo(function RaceTable({ view, rows, snapshot, selected, onSelect, tyres }: Select & { view: StaticView; rows: RaceRow[]; snapshot: Snapshot; /** Each car's tyres; no column without them (stored races from before tyres were kept). */ tyres?: Map<number, CurrentTyre> }) {
  const body = useRef<HTMLTableSectionElement>(null);
  useRowFlip(body, rows.map((row) => row.driver).join(","), snapshot.t);
  const tags = new Map<number, string>();
  for (const flag of snapshot.flags) for (const car of flag.stopped) if (!tags.has(car.driver) && car.role !== "elsewhere") tags.set(car.driver, car.role === "contact" ? "CONTACT?" : car.role === "named" ? "INVOLVED" : "STOPPED");
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label="Race order and splits">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Race order, gaps and last-lap sector splits</caption>
        <thead>
          <tr>
            <th scope="col" className="left">P</th>
            <th scope="col" className="left">Driver</th>
            {tyres && <th scope="col" className="left">Tyre</th>}
            <th scope="col">Gap</th><th scope="col">Int</th>
            <th scope="col">S1</th><th scope="col">S2</th><th scope="col">S3</th>
            <th scope="col">Last lap</th>
          </tr>
        </thead>
        <tbody ref={body}>
          {rows.map((row) => (
            <tr key={row.driver} data-key={row.driver} className={row.driver === selected ? "sel" : ""}>
              <td className="num left muted">{row.position}</td>
              <DriverCell view={view} driver={row.driver} selected={selected} onSelect={onSelect} tag={tags.get(row.driver)} />
              {tyres && <td className="left">{tyres.has(row.driver) ? <TyreMark compound={tyres.get(row.driver)!.compound} age={tyres.get(row.driver)!.age} /> : "–"}</td>}
              {/* 2026 data sends 0 rather than null for the leader, so the leader is taken from the order. */}
              <td className="num">{row.position === 1 ? "Leader" : row.gap ? formatGap(row.gap) : "–"}</td>
              <td className="num muted">{row.position === 1 ? "—" : row.interval ? formatGap(row.interval) : "–"}</td>
              {row.sectors.map((sector, index) => <td key={index}><SectorTime value={sector} mark={row.marks[index]} /></td>)}
              <td className={`num ${styles.lap}`}>
                {formatLapTime(row.lapTime)}
                {row.lapNumber !== null && row.lapNumber !== snapshot.lap - 1 && <span className={`muted ${styles.lapNumber}`}> L{row.lapNumber}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
