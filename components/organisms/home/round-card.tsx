import { Chip } from "@/components/atoms/chip";
import { ChipRow } from "@/components/molecules/chip-row";
import { RoundWinner } from "@/components/molecules/round-winner";
import { SessionChip } from "@/components/molecules/session-chip";
import { cx } from "@/lib/class-names";
import { dateRange, sessionChipState } from "@/lib/home/calendar";
import type { HomeMeeting } from "@/lib/home/data";
import styles from "./round-card.module.css";
import { RoundTrack } from "./round-track";
import { RoundAction } from "./round-action";

/** One round of the season: number and dates, name and circuit, its outline, winner, sessions and main button. */
export function RoundCard({ meeting: m, isNext, now }: { meeting: HomeMeeting; isNext: boolean; now: number }) {
  return (
    <li className={cx(styles.round, m.cancelled && styles.cancelled, isNext && styles.next)}>
      <div className={styles.head}>
        <span className={styles.number}>{m.cancelled ? "–" : `R${m.round}`}</span>
        <time className={styles.dates} dateTime={m.dateStart.slice(0, 10)}>{dateRange(m.dateStart, m.dateEnd)}</time>
      </div>
      <h3 className={styles.name}>{m.name}</h3>
      <p className={styles.circuit}>{m.circuit}</p>
      <RoundTrack meeting={m} isNext={isNext} />
      {m.cancelled ? (
        <Chip>Cancelled</Chip>
      ) : (
        <>
          {m.winner && <RoundWinner winner={m.winner} />}
          <div className={styles.foot}>
            <ChipRow>
              {m.sessions.map((s) => <SessionChip key={s.sessionKey} session={s} state={sessionChipState(s, now)} />)}
            </ChipRow>
            <RoundAction meeting={m} />
          </div>
        </>
      )}
    </li>
  );
}
