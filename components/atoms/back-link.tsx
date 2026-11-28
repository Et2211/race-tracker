import Link from "next/link";
import styles from "./back-link.module.css";

/** "← All sessions" (back to the homepage), or back to another page: "← 2026 season analysis". */
export function BackLink({ href = "/", label = "All sessions" }: { href?: string; label?: string }) {
  return <Link href={href} className={styles.back}>← {label}</Link>;
}
