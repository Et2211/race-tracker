import { SiteLinks } from "@/components/molecules/site-links";
import styles from "./site-footer.module.css";

const DEFAULT = "An unofficial fan site, not affiliated with Formula 1. Data from OpenF1 (CC BY-NC-SA 4.0).";

/** The page's small print, then the "Report a problem · Privacy" links. */
export function SiteFooter({ children = DEFAULT }: { children?: React.ReactNode }) {
  return (
    <footer className={styles.footer}>
      {children} <SiteLinks />
    </footer>
  );
}
