import Link from "next/link";
import { PlainLink } from "@/components/atoms/plain-link";
import { driverHref, raceOfSessionHref } from "@/lib/season/links";
import { buttonClass } from "@/components/atoms/button";
import { Chip } from "@/components/atoms/chip";
import { Eyebrow } from "@/components/atoms/eyebrow";
import { panelClass, smallHeading } from "@/components/atoms/panel";
import { TeamBar } from "@/components/atoms/team-bar";
import { ChipRow } from "@/components/molecules/chip-row";
import { cx } from "@/lib/class-names";
import type { HomeData } from "@/lib/home/data";
import type { SessionSummary } from "@/lib/session/summary";
import { formatLapTime } from "@/lib/timing/format";
import styles from "./latest-race.module.css";

/** "2 red flags", "1 safety car"…: what interrupted a race, for its chips. */
export function incidentChips(incidents: SessionSummary["incidents"]): string[] {
  return [
    incidents.red ? `${incidents.red} red flag${incidents.red > 1 ? "s" : ""}` : null,
    incidents.safetyCar ? `${incidents.safetyCar} safety car${incidents.safetyCar > 1 ? "s" : ""}` : null,
    incidents.vsc ? `${incidents.vsc} VSC` : null,
    incidents.doubleYellow ? `${incidents.doubleYellow} double yellow${incidents.doubleYellow > 1 ? "s" : ""}` : null,
    incidents.yellow ? `${incidents.yellow} yellow${incidents.yellow > 1 ? "s" : ""}` : null,
  ].filter((chip): chip is string => chip !== null);
}

/** The last race: its podium, fastest lap, what interrupted it, and links to the replay and to the race in detail. */
export function LatestRace({ latest, year }: { latest: NonNullable<HomeData["latest"]>; year: number }) {
  const { meeting, summary } = latest;
  const who = (driver: number) => summary.drivers.find((entry) => entry.number === driver);
  const podium = summary.classification.filter((result) => result.position !== null).slice(0, 3);
  const fastest = summary.fastestLap ? who(summary.fastestLap.driver) : null;
  const chips = incidentChips(summary.incidents);
  return (
    <section className={panelClass(styles.recap)} aria-labelledby="latest-title">
      <Eyebrow>Last race{meeting.round ? ` · Round ${meeting.round}` : ""}</Eyebrow>
      <h2 id="latest-title" className={cx(smallHeading, styles.title)}>{meeting.name}</h2>
      <ol className={styles.podium}>
        {podium.map((result) => {
          const info = who(result.driver);
          return (
            <li key={result.driver}>
              <span className={styles.position}>P{result.position}</span>
              <TeamBar colour={info?.colour ?? "transparent"} />
              <span className="code" style={{ fontSize: 17 }}><PlainLink href={driverHref(year, result.driver)}>{info?.name ?? info?.code}</PlainLink></span>
              <span className="name num">#{result.driver}</span>
              <span className={cx("num muted", styles.gap)}>{result.gap ?? "Winner"}</span>
            </li>
          );
        })}
      </ol>
      {fastest && summary.fastestLap && (
        <p className="note">Fastest lap: <strong style={{ color: "var(--text)" }}>{fastest.code}</strong> {formatLapTime(summary.fastestLap.seconds)} on lap {summary.fastestLap.lap}{summary.laps ? ` of ${summary.laps}` : ""}</p>
      )}
      <ChipRow>{chips.length ? chips.map((chip) => <Chip key={chip}>{chip}</Chip>) : <Chip>No flags shown in race</Chip>}</ChipRow>
      <div className={styles.actions}>
        <Link className={buttonClass("cta")} href={`/session/${summary.sessionKey}`}>Watch the replay →</Link>
        <Link className="inline-link" href={raceOfSessionHref(year, summary.sessionKey)} prefetch={false}>The race in detail →</Link>
      </div>
    </section>
  );
}
