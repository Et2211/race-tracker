import { cx } from "@/lib/class-names";
import styles from "./scroll-region.module.css";

/** A wide table that scrolls sideways on a narrow screen, reachable from the keyboard to do so. */
export function ScrollRegion({ label, inset = false, children }: { label: string; inset?: boolean; children: React.ReactNode }) {
  return (
    <div className={cx(inset && "inset", styles.region)} tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  );
}
