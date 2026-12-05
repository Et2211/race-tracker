import { memo } from "react";
import type { Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import { AlertBox } from "@/components/molecules/alert-box";
import { AlertTitle } from "@/components/molecules/alert-title";
import { Badge } from "@/components/atoms/badge";
import { FlagCard } from "./flag-card";
import { RaceControlLog } from "./race-control-log";
import { RedFlagCard } from "./red-flag-card";
import { StartNotice } from "./start-notice";
import styles from "./flag-panels.module.css";

/** The side column's flags: a start not going to plan, a red flag, the safety car, each yellow (or "track clear"), then race control. */
export const FlagPanels = memo(function FlagPanels({ view, snapshot }: { view: StaticView; snapshot: Snapshot }) {
  const sc = snapshot.safetyCar;
  const quiet = !sc && !snapshot.red && snapshot.flags.length === 0;
  return (
    <>
      {snapshot.start && <StartNotice start={snapshot.start} />}
      {snapshot.red && (
        <AlertBox alert className={styles.red}>
          {snapshot.redFlag ? (
            <RedFlagCard red={snapshot.redFlag} view={view} />
          ) : (
            <>
              <Badge tone="red">RED FLAG</Badge>
              <AlertTitle>Session stopped</AlertTitle>
            </>
          )}
        </AlertBox>
      )}
      {sc && (
        <AlertBox alert>
          <Badge>{sc.kind === "VSC" ? "VIRTUAL SAFETY CAR" : "SAFETY CAR"}{sc.ending ? " · ENDING" : ""}</Badge>
          <AlertTitle>Whole track under caution</AlertTitle>
        </AlertBox>
      )}
      {/* Keyed by place, so "track clear" and the first flag are one box that grows into the other. */}
      {quiet ? (
        [
          <AlertBox key={0} alert={false}>
            <Badge tone="outline">TRACK CLEAR</Badge>
            <AlertTitle>No active flags</AlertTitle>
          </AlertBox>,
        ]
      ) : (
        snapshot.flags.map((flag, index) => (
          <AlertBox key={index} alert label={`${flag.flag} flag in marshal sector ${flag.sector}`}>
            <FlagCard flag={flag} view={view} />
          </AlertBox>
        ))
      )}
      <RaceControlLog log={snapshot.log} />
    </>
  );
});
