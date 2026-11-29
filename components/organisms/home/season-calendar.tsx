import { panelClass } from "@/components/atoms/panel";
import { roundsSummary } from "@/lib/home/calendar";
import type { HomeData } from "@/lib/home/data";
import { RoundCard } from "./round-card";
import styles from "./season-calendar.module.css";

/** Every round of the season, the next one marked. */
export function SeasonCalendar({ data }: { data: HomeData }) {
  const nextKey = data.next?.meeting.meetingKey;
  return (
    <section className={panelClass()} aria-labelledby="calendar-title" id="calendar">
      <div className="split">
        <h2 id="calendar-title">{data.year} calendar</h2>
        <span className={`muted ${styles.count}`}>{roundsSummary(data.meetings)}</span>
      </div>
      <ol className={styles.calendar}>
        {data.meetings.map((meeting) => <RoundCard key={meeting.meetingKey} meeting={meeting} isNext={meeting.meetingKey === nextKey} now={data.now} year={data.year} />)}
      </ol>
    </section>
  );
}
