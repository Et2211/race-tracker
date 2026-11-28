"use client";
import { Dialog } from "@/components/molecules/dialog";
import { TeamName } from "@/components/molecules/team-name";
import type { CarPace as CarPaceData, TeamPace } from "@/lib/season/car-pace";
import { LARGE, PaceChart } from "./pace-chart";
import { PaceLine } from "./pace-line";
import styles from "./team-pace-dialog.module.css";

/** A team's chart near full size. */
export function TeamPaceDialog({ team, pace, onClose }: { team: TeamPace; pace: CarPaceData; onClose: () => void }) {
  return (
    <Dialog
      titleId="pace-dialog-title"
      titleClassName={styles.dialogTitle}
      title={<TeamName team={team.team} colour={team.colour} />}
      aside={<span className="muted num"><PaceLine team={team} /></span>}
      onClose={onClose}
    >
      <PaceChart team={team} pace={pace} frame={LARGE} />
    </Dialog>
  );
}
