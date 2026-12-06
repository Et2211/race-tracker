import { PageLayout } from "./page-layout";
import styles from "./dashboard-layout.module.css";

/**
 * A session's page: the masthead, the replay toolbar, the track map beside the side column (flags,
 * race control, worth watching), the timing panels, then driver focus and anything `after` it.
 * With `timingFirst` (a race) the timing panels come straight after the toolbar, above the map.
 * Clicks in the driver focus row keep the selected driver.
 */
export function DashboardLayout({ masthead, footer, toolbar, map, side, timing, focus, after, timingFirst }: {
  masthead: React.ReactNode;
  footer: React.ReactNode;
  toolbar: React.ReactNode;
  map: React.ReactNode;
  side: React.ReactNode;
  timing: React.ReactNode;
  focus: React.ReactNode;
  /** Below everything else. */
  after?: React.ReactNode;
  timingFirst?: boolean;
}) {
  const timingRow = <div className={`${styles.row} ${timingFirst ? "" : styles.top}`.trim()}>{timing}</div>;
  return (
    <PageLayout masthead={masthead} footer={footer}>
      {toolbar}
      {timingFirst && timingRow}
      <div className={timingFirst ? `${styles.row} ${styles.top}` : styles.row}>
        {map}
        <aside className={styles.side}>{side}</aside>
      </div>
      {!timingFirst && timingRow}
      <div className={`${styles.row} ${styles.top}`} data-keeps-selection>{focus}</div>
      {after && <div className={`${styles.row} ${styles.top}`}>{after}</div>}
    </PageLayout>
  );
}
