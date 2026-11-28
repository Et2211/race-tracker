import { cx } from "@/lib/class-names";
import styles from "./panel.module.css";

type Props = React.ComponentPropsWithRef<"section"> & { tone?: "alert" };

/** A card: the dark box most of the page is built from. `tone="alert"` gives it the yellow flag border. */
export function Panel({ tone, className, ...rest }: Props) {
  return <section className={cx(styles.panel, tone === "alert" && styles.alert, className)} {...rest} />;
}

/** The line under a panel's heading. */
export function Lede({ children }: { children: React.ReactNode }) {
  return <p className={styles.lede}>{children}</p>;
}

/** The smaller panel heading size, for side panels. */
export const smallHeading = styles.small;

/** The class for a panel, for elements that can't be a <Panel> yet; `extra` adds the caller's own class. */
export function panelClass(extra?: string, tone?: "alert") {
  return cx(styles.panel, tone === "alert" && styles.alert, extra);
}

/** The class of the line under a panel's heading. */
export const ledeClass = styles.lede;
