"use client";

import { useMemo, useState } from "react";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { neutralisedPeriods } from "@/lib/driver/pace";
import { driverSummary } from "@/lib/driver/summary";
import { passingAid } from "@/lib/timing/passing-aid";
import type { TelemetryIndex } from "@/lib/session/telemetry";
import type { SessionMeta } from "@/lib/session/types";
import { panelClass } from "@/components/atoms/panel";
import { TeamBar } from "@/components/atoms/team-bar";
import { buttonClass } from "@/components/atoms/button";
import { CornersTab } from "./corners-tab";
import { GapsTab } from "./gaps-tab";
import { LapCompareTab } from "./lap-compare-tab";
import { PaceTab } from "./pace-tab";
import { SummaryTab } from "./summary-tab";
import { useCorners, useGapStory, useLapComparison, usePasses, useRacePace } from "./use-driver-focus";
import styles from "./driver-panel.module.css";
import { alignStints } from "@/lib/driver/stints";

type TabId = "summary" | "pace" | "gaps" | "laps" | "corners";
const TABS: { id: TabId; label: string; races?: true }[] = [
  { id: "summary", label: "Summary" },
  { id: "pace", label: "Race pace", races: true },
  { id: "gaps", label: "Gaps", races: true },
  { id: "laps", label: "Lap comparison" },
  { id: "corners", label: "Corners" },
];

/**
 * A deep dive into the selected driver's session so far. Everything is worked out from the session
 * data up to the replay time `t`, so a replay never shows what is still to come and a live session
 * fills in as it runs.
 */
export function DriverPanel({
  meta,
  view,
  selected,
  time,
  live,
  telemetry,
  version,
}: {
  meta: SessionMeta;
  view: StaticView;
  selected: number | null;
  time: number;
  live: boolean;
  telemetry: TelemetryIndex;
  /** Changes whenever more telemetry has loaded. */
  version: number;
}) {
  const [tabChoice, setTab] = useState<TabId>("summary");
  const tabs = TABS.filter((option) => !option.races || meta.kind === "race");
  const tab = tabs.some((option) => option.id === tabChoice) ? tabChoice : "summary";
  const { start, allPasses } = usePasses(meta, time, telemetry, version);
  const summary = useMemo(
    () =>
      selected === null
        ? null
        : driverSummary({ kind: meta.kind, laps: meta.laps, raceControl: meta.raceControl, positions: meta.positions, pits: meta.pits, stints: meta.stints ? alignStints(meta.stints, meta.laps) : null, passes: allPasses, start, live }, selected, time),
    [meta, selected, time, allPasses, start, live],
  );
  const info = selected !== null ? view.drivers[selected] : null;
  const neutral = useMemo(() => neutralisedPeriods(meta.raceControl), [meta.raceControl]);
  const racePace = useRacePace(meta, tab === "pace", selected, time, neutral);
  const gaps = useGapStory(meta, tab === "gaps", selected, time, allPasses, neutral);
  const laps = useLapComparison(meta, tab === "laps" || tab === "corners", selected, time, telemetry, version);
  const corners = useCorners(meta, tab === "laps" || tab === "corners", tab === "corners", laps.traces);

  return (
    <section className={panelClass(styles.panel)} id="driver-focus" aria-labelledby="driver-focus-title">
      <div className="split">
        <h2 id="driver-focus-title">Driver focus</h2>
        {info && (
          <div className={styles.driver}>
            <TeamBar colour={info.colour} height={18} />
            <strong>#{info.number} {info.code}</strong> <span className="muted">{info.name}{info.team ? ` · ${info.team}` : ""}</span>
          </div>
        )}
      </div>
      {selected === null || !summary ? (
        <p className="note">Pick a driver on the map or in a timing table to see their session in detail.</p>
      ) : (
        <>
          {tabs.length > 1 && (
            <div role="group" aria-label="Driver focus view" className={styles.tabs}>
              {tabs.map((option) => (
                <button key={option.id} className={buttonClass("tab")} aria-pressed={option.id === tab} onClick={() => setTab(option.id)}>{option.label}</button>
              ))}
            </div>
          )}
          {tab === "summary" && <SummaryTab summary={summary} driver={selected} view={view} laps={meta.laps} kind={meta.kind} live={live} />}
          {tab === "pace" && racePace.pace && <PaceTab main={racePace.pace.main} rival={racePace.pace.rival} rivals={racePace.rivals} onRival={racePace.setRival} view={view} />}
          {tab === "laps" && (
            <LapCompareTab
              options={laps.options}
              driver={selected}
              lapA={laps.lapA}
              lapB={laps.lapB}
              onLapA={laps.setLapA}
              onLapB={laps.setLapB}
              traces={laps.traces}
              sectors={meta.outline ? [meta.outline.s1 / 10, meta.outline.s2 / 10] : null}
              corners={corners.cornerSet?.corners ?? null}
              view={view}
            />
          )}
          {tab === "corners" && (
            <CornersTab
              options={laps.options}
              driver={selected}
              lapA={laps.lapA}
              lapB={laps.lapB}
              onLapA={laps.setLapA}
              onLapB={laps.setLapB}
              traces={laps.traces}
              set={corners.cornerSet}
              year={corners.year}
              rows={corners.cornerRows}
              view={view}
            />
          )}
          {tab === "gaps" && gaps && <GapsTab gaps={gaps.story} events={gaps.events} neutralLaps={gaps.neutralLaps} view={view} aid={passingAid(meta.session.year)} />}
        </>
      )}
    </section>
  );
}
