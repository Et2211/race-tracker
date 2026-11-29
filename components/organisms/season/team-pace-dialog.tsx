"use client";
import { Dialog } from "@/components/molecules/dialog";
import { TeamName } from "@/components/molecules/team-name";
import type { CarPace as CarPaceData, TeamPace } from "@/lib/season/car-pace";
import { teamSeries } from "@/lib/season/pace-series";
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
      <PaceChart series={teamSeries(team)} others={pace.teams.filter((other) => other !== team).map(teamSeries)} rounds={pace.rounds} ceiling={pace.ceiling} frame={LARGE} />
    </Dialog>
  );
}
