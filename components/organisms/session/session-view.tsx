"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { buildSnapshot, buildStatic } from "@/lib/dashboard/snapshot";
import { currentTarget, qualifyingPrefix, scrubberText } from "@/lib/dashboard/labels";
import { useCarDots } from "@/lib/dashboard/use-car-dots";
import { useTyreStrategy } from "@/lib/dashboard/use-tyre-strategy";
import { useDriverSelection } from "@/lib/hooks/use-driver-selection";
import { useWakeLock } from "@/lib/hooks/use-wake-lock";
import { useThrottled } from "@/lib/replay/use-clock";
import type { SessionLoader } from "@/lib/replay/session-loader";
import { usePlayback } from "@/lib/replay/use-playback";
import { positionHistory, positionHistoryUpTo } from "@/lib/timing/position-history";
import { jumpTargets } from "@/lib/replay/timeline";
import type { SessionMeta } from "@/lib/session/types";
import { raceOfSessionHref } from "@/lib/season/links";
import { PageMasthead } from "@/components/organisms/page-masthead";
import { SiteFooter } from "@/components/organisms/site-footer";
import { DriverPanel } from "@/components/organisms/driver/driver-panel";
import { DashboardLayout } from "@/components/templates/dashboard-layout";
import { FlagPanels } from "./flag-panels";
import { QualifyingPanel } from "./qualifying-panel";
import { PositionChart } from "./position-chart";
import { RacePanel } from "./race-panel";
import { ReplayToolbar } from "./replay-toolbar";
import { StatusPills } from "./status-pills";
import { TrackMapPanel } from "./track-map-panel";
import { TyreStrategyButton } from "./tyre-strategy-button";

const NO_LAPS: SessionMeta["laps"] = [];

/**
 * The session dashboard once its data has arrived. Tables, flags and inference are worked out a few
 * times a second (`slowTime`), the car dots every frame.
 */
export function SessionView({ loader, meta, initialTime, onPlayhead, live }: { loader: SessionLoader; meta: SessionMeta; initialTime: number | null; onPlayhead: (time: number) => void; live: boolean }) {
  // Live, the session object changes every second; these only change when their inputs do.
  const staticLaps = live ? NO_LAPS : meta.laps; // live has no laps of its own to count: its total is the planned one
  const view = useMemo(
    () => buildStatic({ drivers: meta.drivers, kind: meta.kind, laps: staticLaps, outline: meta.outline, rotation: meta.rotation, plannedLaps: live ? meta.plannedLaps : null }),
    [meta.drivers, meta.kind, staticLaps, meta.outline, meta.rotation, live, meta.plannedLaps],
  );
  const targets = useMemo(() => jumpTargets(meta.kind, meta.laps, meta.raceControl, meta.session.session_name), [meta.kind, meta.laps, meta.raceControl, meta.session.session_name]);
  const playback = usePlayback({ meta, loader, live, initialTime });
  // Keep the screen on while there is something to watch: live until it's over, a replay while it plays.
  useWakeLock(live ? !playback.finished : playback.clock.playing);
  const time = playback.clock.t;
  const slowTime = useThrottled(time, 200);
  const { telemetry, version } = loader;
  const snapshot = useMemo(() => buildSnapshot(meta, view, telemetry, slowTime), [meta, view, telemetry, slowTime, version]); // eslint-disable-line react-hooks/exhaustive-deps
  // Retired from the race, or knocked out of qualifying: not drawn.
  const offMap = useMemo(() => [...snapshot.retired, ...snapshot.knockedOut], [snapshot]);
  const cars = useCarDots(telemetry, view.transform, time, version, offMap);
  const tyres = useTyreStrategy(meta, snapshot, live);
  // How the race order changed lap by lap, as far as the replay has got (nothing from the future).
  const positionHistoryAll = useMemo(() => (meta.kind === "race" ? positionHistory(meta.laps, meta.positions) : []), [meta.kind, meta.laps, meta.positions]);
  const positionSoFar = useMemo(() => positionHistoryUpTo(positionHistoryAll, slowTime), [positionHistoryAll, slowTime]);

  // Tell the loader where the playhead is (to the minute) so it downloads that window first.
  const playheadMinute = Math.floor(slowTime / 60_000);
  useEffect(() => onPlayhead(playheadMinute * 60_000), [playheadMinute, onPlayhead]);

  const { selected, select } = useDriverSelection();
  const target = currentTarget(targets, meta.kind, time);
  const prefix = qualifyingPrefix(meta.session.session_name);
  const year = meta.session.year;
  // The index fills in place; `version` changes as it does.
  const loadedRanges = useMemo(() => telemetry.ranges(), [telemetry, version]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickerCurrent = useMemo(() => ({ year, meetingKey: meta.meeting.meeting_key, sessionKey: meta.session.session_key }), [year, meta.meeting.meeting_key, meta.session.session_key]);
  // Screen readers hear the position when it changes meaningfully, not every second of playback.
  const scrubText = scrubberText({ kind: meta.kind, beforeStart: snapshot.beforeStart, lap: snapshot.lap, totalLaps: view.totalLaps, sessionName: meta.session.session_name, targetLabel: target?.label, time: slowTime });

  return (
    <DashboardLayout
      timingFirst={meta.kind === "race"}
      masthead={
        <PageMasthead
          back
          title={meta.meeting.meeting_name}
          sub={
            <>
              {meta.session.circuit_short_name} · {meta.session.session_name} · {year}
              {/* A replayed grand prix: its strategies, wear, stops and more in the season analysis. Not live: the race isn't stored until it's over. */}
              {!live && meta.session.session_name === "Race" ? (
                <>
                  {" · "}
                  <Link href={raceOfSessionHref(year, meta.session.session_key)} className="inline-link" prefetch={false}>
                    The race in detail →
                  </Link>
                </>
              ) : null}
            </>
          }
          aside={<StatusPills session={meta.session} kind={meta.kind} live={live} finished={playback.finished} snapshot={snapshot} totalLaps={view.totalLaps} target={target} />}
        />
      }
      footer={
        <SiteFooter>
          Data: OpenF1 (unofficial, not affiliated with Formula 1; CC BY-NC-SA 4.0). Track outline drawn from OpenF1 car positions; marshal-sector limits from MultiViewer circuit data where available. Stopped-car detection is calculated here from car speed and position, not reported by the stewards. Lap data has no deleted-lap flag; laps are removed using race-control deletion messages.
        </SiteFooter>
      }
      toolbar={
        <ReplayToolbar
          meta={meta}
          live={live}
          playback={playback}
          snapshot={snapshot}
          totalLaps={view.totalLaps}
          targets={targets}
          target={target}
          prefix={prefix}
          slowTime={slowTime}
          pickerCurrent={pickerCurrent}
          loadedRanges={loadedRanges}
          scrubText={scrubText}
          progress={loader.progress}
          onRetryChunks={loader.retryChunks}
        />
      }
      map={<TrackMapPanel meta={meta} view={view} snapshot={snapshot} cars={cars} selected={selected} onSelect={select} prefix={prefix} progress={loader.progress} />}
      side={
        <>
          <FlagPanels view={view} snapshot={snapshot} />
        </>
      }
      timing={
        <>
          {snapshot.race && (
            <RacePanel
              sessionName={meta.session.session_name}
              view={view}
              rows={snapshot.race}
              snapshot={snapshot}
              selected={selected}
              onSelect={select}
              // Stored races before tyres were kept have no stints; live ones fill in from the feed.
              tyres={tyres?.tyres}
              action={tyres ? <TyreStrategyButton meta={meta} strategy={tyres.strategy} beforeStart={snapshot.beforeStart} live={live} /> : null}
            />
          )}
          {/* A race's qualifying comes after the race: the race order is what people open the page for. */}
          {snapshot.qualifying && <QualifyingPanel meta={meta} view={view} qualifying={snapshot.qualifying} time={snapshot.t} selected={selected} onSelect={select} prefix={prefix} />}
        </>
      }
      focus={<DriverPanel meta={meta} view={view} selected={selected} time={slowTime} live={live} telemetry={telemetry} version={version} />}
      after={meta.kind === "race" ? <PositionChart history={positionSoFar} view={view} totalLaps={view.totalLaps} selected={selected} beforeStart={snapshot.beforeStart} /> : null}
    />
  );
}
