import styles from "./no-car.module.css";

export function NoCar({ verdict, why }: { verdict: string; why: string }) {
  return (
    <div className="inset">
      <div className={styles.verdict}>{verdict}</div>
      <div className={`muted ${styles.why}`}>{why}</div>
    </div>
  );
}
