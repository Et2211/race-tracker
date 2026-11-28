import Link from "next/link";
import { Chip } from "@/components/atoms/chip";
import { ChipRow } from "@/components/molecules/chip-row";
import { RoundWinner } from "@/components/molecules/round-winner";
import { SessionChip } from "@/components/molecules/session-chip";
import { cx } from "@/lib/class-names";
import { dateRange, roundAction, sessionChipState } from "@/lib/home/calendar";
import type { HomeMeeting } from "@/lib/home/data";
import { SHAPE_VIEWBOX } from "@/lib/session/summary";
import styles from "./round-card.module.css";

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
      <RoundTrack meeting={m} />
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

/** The circuit's outline, or an empty box where there is none yet. */
function RoundTrack({ meeting: m }: { meeting: HomeMeeting }) {
  if (!m.shape) return <div className={cx(styles.track, styles.placeholder)} aria-hidden="true" />;
  return (
    <div className={styles.figure}>
      <svg className={styles.track} viewBox={SHAPE_VIEWBOX} aria-hidden="true"><path d={m.shape.path} /></svg>
    </div>
  );
}

/** "▶ Watch the race", or why there is nothing to watch yet. */
function RoundAction({ meeting: m }: { meeting: HomeMeeting }) {
  const action = roundAction(m);
  if (action.kind === "off") return <span className={cx(styles.action, styles.off)}>{action.text}</span>;
  return (
    <Link href={`/session/${action.session.sessionKey}`} className={styles.action} aria-label={`${action.label}: ${m.name}`}>
      <span aria-hidden="true">▶</span> {action.label}
    </Link>
  );
}
