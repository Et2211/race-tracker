"use client";

import { IconButton } from "@/components/atoms/icon-button";
import { TeamName } from "@/components/molecules/team-name";
import { typicalGap, type CarPace, type TeamPace } from "@/lib/season/car-pace";
import { PaceChart, SMALL } from "./pace-chart";
import styles from "./team-pace-panel.module.css";

/** "typically 0.26% back · fastest 8×" (two text pieces, as it has always rendered). */
export function PaceLine({ team }: { team: TeamPace }) {
  return <>{typicalGap(team)}{team.fastest ? ` · fastest ${team.fastest}×` : ""}</>;
}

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

/** Four corners pointing out: "show larger". */
function ExpandIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
