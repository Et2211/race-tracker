import type { StaticView } from "@/lib/dashboard/snapshot";
import type { Battle } from "@/lib/timing/battles";
import { battleDetail, strategyNote, tyreText } from "@/lib/dashboard/watch-words";
import styles from "./battle-row.module.css";
import { TeamBar } from "@/components/atoms/team-bar";

/** One pair: who is on whom for which place, the gap, their tyres, and why it may not be a straight fight. Selects the chasing car. */
export function BattleRow({ battle: b, view, year, selected, onSelect }: { battle: Battle; view: StaticView; year: number; selected: boolean; onSelect: (driver: number) => void }) {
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
