"use client";

import { memo, useRef } from "react";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { useRowFlip } from "@/lib/hooks/use-row-flip";
import { DriverCell, type Select } from "@/components/molecules/driver-cell";
import { SectorTime } from "@/components/molecules/sector-time";
import { formatLapTime } from "@/lib/timing/format";
import type { QualifyingPhase } from "@/lib/timing/qualifying";
import styles from "./qualifying-table.module.css";

/** One qualifying phase (or a practice session): each driver's best sectors and lap, with the cut line. Rows slide as the order changes. */
export const QualifyingTable = memo(function QualifyingTable({ view, phase, time, selected, onSelect, title }: Select & { view: StaticView; phase: QualifyingPhase; time: number; title?: string }) {
  const body = useRef<HTMLTableSectionElement>(null);
  useRowFlip(body, `${phase.phase}:${phase.rows.map((row) => row.driver).join(",")}:${phase.noTime.join(",")}`, time);
  const name = title ?? `Qualifying sector times, Q${phase.phase}`;
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label={name}>
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">{name}</caption>
        <thead>
          <tr>
            <th scope="col" className="left">P</th>
            <th scope="col" className="left">Driver</th>
            <th scope="col">S1</th><th scope="col">S2</th><th scope="col">S3</th>
            <th scope="col">Lap</th><th scope="col">Gap</th>
          </tr>
        </thead>
        <tbody ref={body}>
          {phase.rows.map((row) => (
            <tr key={row.driver} data-key={row.driver} className={`${row.driver === selected ? "sel" : ""} ${phase.cutAfter === row.position ? "cut" : ""}`}>
              <td className="num left muted">{row.position}</td>
              <DriverCell view={view} driver={row.driver} selected={selected} onSelect={onSelect} showName />
              {row.sectors.map((sector, index) => <td key={index}><SectorTime value={sector} mark={row.marks[index]} /></td>)}
              <td className={`num ${styles.lap}`}>{formatLapTime(row.lap)}</td>
              <td className="num muted">{row.position === 1 ? "—" : `+${row.gap.toFixed(3)}`}</td>
            </tr>
          ))}
          {phase.noTime.map((driver) => (
            <tr key={driver} data-key={driver} className={driver === selected ? "sel" : ""}>
              <td className="num left muted">–</td>
              <DriverCell view={view} driver={driver} selected={selected} onSelect={onSelect} showName />
              <td colSpan={5} className="num muted">No valid time</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});

