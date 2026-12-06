"use client";

import type { Snapshot } from "@/lib/dashboard/model";
import type { SessionLoader } from "@/lib/replay/session-loader";
import type { Playback } from "@/lib/replay/use-playback";
import type { JumpTarget } from "@/lib/replay/timeline";
import { replayAfter } from "@/lib/session/catalog";
import type { SessionMeta } from "@/lib/session/types";
import { practiceClock, qualifyingClock } from "@/lib/timing/session-clock";
import { ToolbarRow } from "@/components/molecules/toolbar-row";
import { ToolbarSpacer } from "@/components/molecules/toolbar-spacer";
import { ClockLabel } from "./clock-label";
import { FinishedLine } from "./finished-line";
import { JumpTo } from "./jump-to";
import { LiveStatusLine } from "./live-status-line";
import { LoadNote } from "./load-note";
import { PlaybackControls } from "./playback-controls";
import { PracticeClockPill } from "./practice-clock-pill";
import { QualifyingClockPill } from "./qualifying-clock-pill";
import { Scrubber } from "./scrubber";
import { SessionPicker } from "./session-picker";
import { SkipBreaks } from "./skip-breaks";
import { SyncControl } from "./sync-control";
import styles from "./replay-toolbar.module.css";

/**
 * The controls above the dashboard, in two rows and the scrubber: what is being watched (the
 * session, or the live feed's state, and where the replay is), then the controls (play and speed,
 * jumps, sync to video); under them how much car data has loaded.
 */
export function ReplayToolbar({ meta, live, playback, snapshot, totalLaps, targets, target, prefix, slowTime, pickerCurrent, loadedRanges, scrubText, progress, onRetryChunks }: {
  meta: SessionMeta;
  live: boolean;
  playback: Playback;
  snapshot: Snapshot;
  /** The race distance in laps, once known (not while live). */
  totalLaps: number | null;
  targets: JumpTarget[];
  /** The phase or lap being shown. */
  target: JumpTarget | undefined;
  prefix: string;
  /** The session time, updated a few times a second. */
  slowTime: number;
  pickerCurrent: { year: number; meetingKey: number; sessionKey: number };
  loadedRanges: [number, number][];
  scrubText: string;
  progress: SessionLoader["progress"];
  onRetryChunks: () => void;
}) {
  const { clock, liveClock } = playback;
  const year = meta.session.year;
  const qualifyingTimer = meta.kind === "qualifying" ? qualifyingClock(meta.raceControl, slowTime, prefix === "SQ", year, meta.meeting.gmt_offset ?? meta.session.gmt_offset) : null;
  const practiceTimer = meta.kind === "practice" ? practiceClock(meta.session, meta.raceControl, slowTime) : null;
  return (
    <div className={styles.toolbar} role="region" aria-label="Session and replay controls" data-keeps-selection>
      <ToolbarRow>
        {!live && <SessionPicker label={`${meta.meeting.meeting_name} · ${meta.session.session_name}`} current={pickerCurrent} />}
        {playback.finished ? (
          <FinishedLine sessionKey={meta.session.session_key} replayAt={playback.sessionEnd + replayAfter(meta.kind === "practice")} />
        ) : (
          live && <LiveStatusLine status={playback.liveStatus} behind={liveClock.behind} synced={liveClock.synced} following={liveClock.following} onCatchUp={liveClock.toTarget} />
        )}
        {qualifyingTimer && <QualifyingClockPill clock={qualifyingTimer} prefix={prefix} live={live} time={slowTime} />}
        {practiceTimer && <PracticeClockPill clock={practiceTimer} name={meta.session.session_name} live={live} time={slowTime} />}
        <ToolbarSpacer />
        <ClockLabel live={live} meta={meta} snapshot={snapshot} totalLaps={totalLaps} target={target} time={clock.t} />
      </ToolbarRow>
      <ToolbarRow>
        <PlaybackControls playing={clock.playing} onPlaying={clock.setPlaying} speed={live ? null : clock.speed} onSpeed={playback.setSpeed} />
        <JumpTo kind={meta.kind} targets={targets} current={target} onSeek={playback.seek} />
        {!live && playback.quiet.length > 0 && <SkipBreaks checked={playback.skipBreaks} onChange={playback.setSkipBreaks} />}
        <ToolbarSpacer />
        <SyncControl live={live} points={playback.points} synced={playback.synced} playing={clock.playing} onSync={playback.syncTo} onNudge={playback.nudge} />
      </ToolbarRow>
      <Scrubber loadedRanges={loadedRanges} start={meta.span.start} end={playback.scrubEnd} time={clock.t} onSeek={playback.seek} valueText={scrubText} />
      <LoadNote meta={meta} live={live} progress={progress} onRetry={onRetryChunks} onSeek={playback.seek} />
    </div>
  );
}
