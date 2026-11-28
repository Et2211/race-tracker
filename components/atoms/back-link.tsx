import Link from "next/link";
import styles from "./back-link.module.css";

/** "← All sessions": back to the homepage. */
export function BackLink() {
  return <Link href="/" className={styles.back}>← All sessions</Link>;
}
