import type { StaticView } from "@/lib/dashboard/snapshot";
import { TeamBar } from "@/components/atoms/team-bar";
import styles from "./driver-cell.module.css";

export type Select = { selected: number | null; onSelect: (driver: number) => void };

/** A timing table's driver cell: a button that selects the driver, with team colour, code and, optionally, name and a tag. */
export function DriverCell({ view, driver, selected, onSelect, showName, tag }: Select & { view: StaticView; driver: number; showName?: boolean; tag?: string }) {
  const info = view.drivers[driver];
  return (
    <th scope="row">
      <button className={styles.button} data-driver={driver} onClick={() => onSelect(driver)} aria-pressed={selected === driver}>
        <TeamBar colour={info?.colour ?? "transparent"} />
        <span className="code">{info?.code ?? `#${driver}`}</span>
        {showName && <span className="name">{info?.name}</span>}
        {tag && <span className={styles.tag}>{tag}</span>}
        <span className="sr-only">, select driver</span>
      </button>
    </th>
  );
}
