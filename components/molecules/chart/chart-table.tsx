import styles from "./chart.module.css";

/** A chart's numbers as a table, folded away under it: `summary` opens it, `label` names its scrolling region. */
export function ChartTable({ summary, label, children }: { summary: string; label: string; children: React.ReactNode }) {
  return (
    <details className={styles.table}>
      <summary>{summary}</summary>
      <div className={styles.scroll} tabIndex={0} role="region" aria-label={label}>
        {children}
      </div>
    </details>
  );
}
