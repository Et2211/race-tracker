import type { JumpTarget } from "@/lib/replay/timeline";
import type { SessionKind } from "@/lib/session/types";
import { PHASE_LEAD_MS } from "@/lib/dashboard/labels";
import { buttonClass, buttonGroupClass } from "@/components/atoms/button";
import styles from "./jump-to.module.css";

/** Qualifying: a button per phase, landing just before it starts. Otherwise a drop-down of laps (or moments). */
export function JumpTo({ kind, targets, current, onSeek }: { kind: SessionKind; targets: JumpTarget[]; current: JumpTarget | undefined; onSeek: (time: number) => void }) {
  if (targets.length === 0) return null;
  if (kind === "qualifying") {
    return (
      <div role="group" aria-label="Jump to a phase" className={buttonGroupClass}>
        {targets.map((target) => (
          <button key={target.label} className={buttonClass("seg")} aria-pressed={current?.label === target.label} onClick={() => onSeek(target.t - PHASE_LEAD_MS)}>{target.label}</button>
        ))}
      </div>
    );
  }
  return (
    <label className={styles.control}>
      <span className={`muted ${styles.label}`}>Jump to</span>
      <select className={buttonClass("picker")} value="" onChange={(event) => event.target.value && onSeek(Number(event.target.value))}>
        <option value="">Lap…</option>
        {targets.map((target) => <option key={target.label} value={target.t}>{target.label}</option>)}
      </select>
    </label>
  );
}
