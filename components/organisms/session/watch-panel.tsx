import { memo } from "react";
import type { Snapshot } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";
import type { Battle } from "@/lib/timing/battles";
import { battleDetail, strategyNote, tyreText } from "@/lib/dashboard/watch-words";
import styles from "./watch-panel.module.css";
import { ledeClass, panelClass, smallHeading } from "@/components/atoms/panel";
import { TeamBar } from "@/components/atoms/team-bar";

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

/** One pair: who is on whom for which place, the gap, their tyres, and why it may not be a straight fight. Selects the chasing car. */
function BattleRow({ battle: b, view, year, selected, onSelect }: { battle: Battle; view: StaticView; year: number; selected: boolean; onSelect: (driver: number) => void }) {
  const who = (n: number) => {
    const d = view.drivers[n];
    return d ? `${d.name} #${n}` : `#${n}`;
  };
  return (
    <button className={styles.row} onClick={() => onSelect(b.behind)} aria-pressed={selected}>
      <span className={styles.pair}>
        <span className={`${styles.kind} ${styles[b.strategy ? "strategy" : b.kind]}`}>{b.strategy ? "Strategy" : b.kind === "fight" ? "Fight" : b.kind === "catching" ? "Catching" : "Close"}</span>
        <TeamBar colour={view.drivers[b.behind]?.colour ?? "transparent"} height={14} />
        <strong>{who(b.behind)}</strong> on <TeamBar colour={view.drivers[b.ahead]?.colour ?? "transparent"} height={14} />
        <strong>{who(b.ahead)}</strong> for P{b.position}
      </span>
      <span className={styles.detail}>{battleDetail(b, year)}. Onboard: {view.drivers[b.behind]?.name ?? `#${b.behind}`}.</span>
      <span className={styles.detail}>
        Tyres: {view.drivers[b.behind]?.name ?? `#${b.behind}`} {tyreText(b.tyres.behind)} · {view.drivers[b.ahead]?.name ?? `#${b.ahead}`} {tyreText(b.tyres.ahead)}
      </span>
      {b.strategy && <span className={`${styles.detail} ${styles.strategyNote}`}>{strategyNote(b, (n) => view.drivers[n]?.name ?? `#${n}`)}</span>}
    </button>
  );
}
