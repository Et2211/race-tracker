import styles from "./skip-breaks.module.css";

/** Qualifying replays: skip the quiet stretches between phases. */
export function SkipBreaks({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className={styles.control}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      Skip breaks
    </label>
  );
}
