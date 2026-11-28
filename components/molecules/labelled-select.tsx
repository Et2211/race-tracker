import styles from "./labelled-select.module.css";

/** A drop-down with its label in front: "Compare with [VER · Max Verstappen ▾]". */
export function LabelledSelect<T extends string | number>({ label, value, onChange, children }: { label: React.ReactNode; value: T | ""; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <label className={styles.field}>
      <span className="muted">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>{children}</select>
    </label>
  );
}

/** Drop-downs side by side, wrapping onto more lines as needed. */
export function SelectRow({ children }: { children: React.ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
