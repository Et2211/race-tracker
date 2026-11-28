import styles from "./mini-table.module.css";

/** A small ruled table inside a card, its caption for screen readers only. */
export function MiniTable({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <table className={styles.mini}>
      <caption className="sr-only">{caption}</caption>
      {children}
    </table>
  );
}
