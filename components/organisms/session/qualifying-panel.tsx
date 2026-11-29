"use client";

import { useState } from "react";
import type { QualifyingView } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { SessionMeta } from "@/lib/session/types";
import type { Phase } from "@/lib/timing/qualifying";
import { buttonClass } from "@/components/atoms/button";
import { ledeClass, panelClass } from "@/components/atoms/panel";
import { CutLine } from "./cut-line";
import { IdealLap } from "./ideal-lap";
import { QualifyingTable } from "./qualifying-table";
import styles from "./qualifying-panel.module.css";

/** Qualifying's (or practice's) best laps: a tab per phase, the table, the key, and the ideal lap. */
export function QualifyingPanel({ meta, view, qualifying, time, selected, onSelect, prefix }: {
  meta: SessionMeta;
  view: StaticView;
  qualifying: QualifyingView;
  /** The snapshot's time, for the table's row animation. */
  time: number;
  selected: number | null;
  onSelect: (driver: number) => void;
  prefix: string;
}) {
  const [phaseChoice, setPhaseChoice] = useState<Phase | null>(null);
  const phase = phaseChoice ?? qualifying.current ?? qualifying.phases.at(-1)?.phase ?? 1;
  const shown = qualifying.phases.find((candidate) => candidate.phase === phase);
  const practice = meta.kind === "practice";
  return (
    <section className={panelClass(styles.panel)}>
      <div>
        <h2>{qualifying.sessionName} · sector times</h2>
        <p className={ledeClass}>{practice ? "Best lap per driver. Deleted laps don't count." : "Best lap per driver in each phase. Deleted laps don't count."}</p>
      </div>
      {!practice && (
        <div role="group" aria-label="Qualifying phase" className={styles.phases}>
          {qualifying.phases.map((candidate) => (
            <button key={candidate.phase} className={buttonClass("tab")} aria-pressed={candidate.phase === phase} onClick={() => setPhaseChoice(candidate.phase)}>{prefix}{candidate.phase}</button>
          ))}
        </div>
      )}
      {shown ? <QualifyingTable view={view} phase={shown} time={time} selected={selected} onSelect={onSelect} title={practice ? `${meta.session.session_name} best laps` : undefined} /> : <p className="note">No timed laps yet.</p>}
      <CutLine cut={!shown?.cutAfter ? null : qualifying.final || shown.decided ? "decided" : "running"} />
      {qualifying.ideal && <IdealLap ideal={qualifying.ideal} view={view} />}
    </section>
  );
}
