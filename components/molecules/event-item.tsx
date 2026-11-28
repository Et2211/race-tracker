import styles from "./event-item.module.css";

export function EventItem({ when, children }: { when: React.ReactNode; children: React.ReactNode }) {
  return (
    <li>
      <span className={styles.when}>{when}</span>
      <span>{children}</span>
    </li>
  );
}
