import { PageLayout } from "./page-layout";
import styles from "./dashboard-layout.module.css";

/**
 * A session's page: the masthead, the replay toolbar, the track map beside the side column (flags,
 * race control, worth watching), the timing panels, then driver focus and anything `after` it.
 * Clicks in the driver focus row keep the selected driver.
 */
export function DashboardLayout({ masthead, footer, toolbar, map, side, timing, focus, after }: {
  masthead: React.ReactNode;
  footer: React.ReactNode;
  toolbar: React.ReactNode;
  map: React.ReactNode;
  side: React.ReactNode;
  timing: React.ReactNode;
  focus: React.ReactNode;
  /** Below everything else. */
  after?: React.ReactNode;
}) {
  return (
    <PageLayout masthead={masthead} footer={footer}>
      {toolbar}
      <div className={styles.row}>
        {map}
        <aside className={styles.side}>{side}</aside>
      </div>
      <div className={`${styles.row} ${styles.top}`}>{timing}</div>
      <div className={`${styles.row} ${styles.top}`} data-keeps-selection>{focus}</div>
      {after && <div className={`${styles.row} ${styles.top}`}>{after}</div>}
    </PageLayout>
  );
}
