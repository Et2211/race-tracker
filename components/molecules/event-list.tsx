import styles from "./event-list.module.css";

/** A ruled list of things that happened, each with when (a lap or a time) on the left. */
export function EventList({ children }: { children: React.ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}
