import { Chip } from "@/components/atoms/chip";
import { ChipRow } from "@/components/molecules/chip-row";
import { RoundWinner } from "@/components/molecules/round-winner";
import { SessionChip } from "@/components/molecules/session-chip";
import { cx } from "@/lib/class-names";
import { driverHref } from "@/lib/season/links";
import { dateRange, sessionChipState } from "@/lib/home/calendar";
import type { HomeMeeting } from "@/lib/home/data";
import styles from "./round-card.module.css";
import { RoundTrack } from "./round-track";
import { RoundAction } from "./round-action";

/** One round of the season: number and dates, name and circuit, its outline, winner, sessions and buttons. */
export function RoundCard({ meeting: meeting, isNext, now, year }: { meeting: HomeMeeting; isNext: boolean; now: number; year: number }) {
  return (
    <li className={cx(styles.round, meeting.cancelled && styles.cancelled, isNext && styles.next)}>
      <div className={styles.head}>
        <span className={styles.number}>{meeting.cancelled ? "–" : `R${meeting.round}`}</span>
        <time className={styles.dates} dateTime={meeting.dateStart.slice(0, 10)}>{dateRange(meeting.dateStart, meeting.dateEnd)}</time>
      </div>
      <h3 className={styles.name}>{meeting.name}</h3>
      <p className={styles.circuit}>{meeting.circuit}</p>
      <RoundTrack meeting={meeting} isNext={isNext} />
      {meeting.cancelled ? (
        <Chip>Cancelled</Chip>
      ) : (
        <>
          {meeting.winner && <RoundWinner winner={meeting.winner} href={driverHref(year, meeting.winner.number)} />}
          <div className={styles.foot}>
            <ChipRow>
              {meeting.sessions.map((session) => <SessionChip key={session.sessionKey} session={session} state={sessionChipState(session, now)} />)}
            </ChipRow>
            <RoundAction meeting={meeting} year={year} />
          </div>
        </>
      )}
    </li>
  );
}
