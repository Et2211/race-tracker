import type { StaticView } from "@/lib/dashboard/snapshot";
import type { Battle } from "@/lib/timing/battles";
import { battleDetail, strategyNote, tyreText } from "@/lib/dashboard/watch-words";
import styles from "./battle-row.module.css";
import { TeamBar } from "@/components/atoms/team-bar";

/** One pair: who is on whom for which place, the gap, their tyres, and why it may not be a straight fight. Selects the chasing car. */
export function BattleRow({ battle: battle, view, year, selected, onSelect }: { battle: Battle; view: StaticView; year: number; selected: boolean; onSelect: (driver: number) => void }) {
  const who = (driver: number) => {
    const info = view.drivers[driver];
    return info ? `${info.name} #${driver}` : `#${driver}`;
  };
  return (
    <button className={styles.row} onClick={() => onSelect(battle.behind)} aria-pressed={selected}>
      <span className={styles.pair}>
        <span className={`${styles.kind} ${styles[battle.strategy ? "strategy" : battle.kind]}`}>{battle.strategy ? "Strategy" : battle.kind === "fight" ? "Fight" : battle.kind === "catching" ? "Catching" : "Close"}</span>
        <TeamBar colour={view.drivers[battle.behind]?.colour ?? "transparent"} height={14} />
        <strong>{who(battle.behind)}</strong> on <TeamBar colour={view.drivers[battle.ahead]?.colour ?? "transparent"} height={14} />
        <strong>{who(battle.ahead)}</strong> for P{battle.position}
      </span>
      <span className={styles.detail}>{battleDetail(battle, year)}. Onboard: {view.drivers[battle.behind]?.name ?? `#${battle.behind}`}.</span>
      <span className={styles.detail}>
        Tyres: {view.drivers[battle.behind]?.name ?? `#${battle.behind}`} {tyreText(battle.tyres.behind)} · {view.drivers[battle.ahead]?.name ?? `#${battle.ahead}`} {tyreText(battle.tyres.ahead)}
      </span>
      {battle.strategy && <span className={`${styles.detail} ${styles.strategyNote}`}>{strategyNote(battle, (driver) => view.drivers[driver]?.name ?? `#${driver}`)}</span>}
    </button>
  );
}
