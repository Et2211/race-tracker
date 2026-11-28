"use client";

import { IconButton } from "@/components/atoms/icon-button";
import { TeamName } from "@/components/molecules/team-name";
import { type CarPace, type TeamPace } from "@/lib/season/car-pace";
import { PaceChart, SMALL } from "./pace-chart";
import styles from "./team-pace-panel.module.css";
import { PaceLine } from "./pace-line";
import { ExpandIcon } from "@/components/atoms/expand-icon";

/** One team's small chart, with its typical gap and a button to see it larger. */
export function TeamPacePanel({ team, pace, onExpand }: { team: TeamPace; pace: CarPace; onExpand: () => void }) {
  return (
    <figure className={styles.panel} data-team-chart="">
      <figcaption className={styles.head}>
        <TeamName team={team.team} colour={team.colour} />
        <IconButton label={`Show ${team.team} larger`} title="Show larger" onClick={onExpand}>
          <ExpandIcon />
        </IconButton>
      </figcaption>
      <p className={`${styles.sub} muted num`}><PaceLine team={team} /></p>
      <PaceChart team={team} pace={pace} frame={SMALL} />
    </figure>
  );
}
