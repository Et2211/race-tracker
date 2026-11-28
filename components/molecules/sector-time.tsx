import type { Mark } from "@/lib/timing/qualifying";
import { formatSector } from "@/lib/timing/format";
import { cx } from "@/lib/class-names";
import styles from "./sector-time.module.css";

const CUE = { purple: "◆", green: "▲" } as const;

/** A sector time. Purple and green also carry a shape and hidden text, so colour is never the only cue. */
export function SectorTime({ value, mark }: { value: number | null; mark: Mark }) {
  return (
    <span className={cx(styles.time, mark && styles[mark])}>
      {mark && <span className={styles.cue} aria-hidden="true">{CUE[mark]}</span>}
      {formatSector(value)}
      {mark && <span className="sr-only">{mark === "purple" ? " fastest overall" : " personal best"}</span>}
    </span>
  );
}
