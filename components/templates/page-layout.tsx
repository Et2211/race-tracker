import styles from "./page-layout.module.css";

/** A page: its masthead, its content (the page's `<main>`), and its footer. */
export function PageLayout({ masthead, footer, children }: { masthead?: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      {masthead}
      <main className={styles.main}>{children}</main>
      {footer}
    </div>
  );
}
