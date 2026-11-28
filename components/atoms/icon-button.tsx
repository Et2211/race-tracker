import styles from "./icon-button.module.css";

/** A small square button holding an icon; `label` is what it does, for screen readers; `title` is its hover tooltip (the label by default). */
export function IconButton({ label, title = label, onClick, children }: { label: string; title?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={styles.button} onClick={onClick} aria-label={label} title={title}>
      {children}
    </button>
  );
}
