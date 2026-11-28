import { memo } from "react";
import type { Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import styles from "./watch-panel.module.css";
import { ledeClass, panelClass, smallHeading } from "@/components/atoms/panel";
import { BattleRow } from "./battle-row";

const STREAMS = [
  { name: "F1 TV", href: "https://f1tv.formula1.com/" },
  { name: "NOW", href: "https://www.nowtv.com/watch/home" },
];

/** Who to watch right now, worked out from the gaps between cars at each crossing of the line. */
export const WatchPanel = memo(function WatchPanel({ view, year, watch, selected, onSelect }: { view: StaticView; year: number; watch: NonNullable<Snapshot["watch"]>; selected: number | null; onSelect: (driver: number) => void }) {
  return (
    <section className={panelClass(styles.panel)} aria-labelledby="watch-title">
      <div>
        <h2 id="watch-title" className={smallHeading}>Worth watching</h2>
        <p className={ledeClass}>Cars within a second of each other, or closing in on the car ahead.</p>
      </div>
      {watch.note ? (
        <p className="note">{watch.note}</p>
      ) : watch.battles.length === 0 ? (
        <p className="note">No close fights right now: every car is more than two seconds from the next.</p>
      ) : (
        <ol className={styles.list}>
          {watch.battles.map((b) => (
            <li key={`${b.ahead}-${b.behind}`}>
              <BattleRow battle={b} view={view} year={year} selected={selected === b.behind} onSelect={onSelect} />
            </li>
          ))}
        </ol>
      )}
      <div className={styles.streams}>
        {STREAMS.map((s) => (
          <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className={styles.stream}>
            Open {s.name} ↗
          </a>
        ))}
      </div>
      <p className="note">Streams open in a new tab. Onboard cameras are on F1 TV.</p>
    </section>
  );
});
