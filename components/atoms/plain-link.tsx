import Link from "next/link";
import { cx } from "@/lib/class-names";
import styles from "./plain-link.module.css";

/** A link that looks like the text around it (underlined on hover): a driver's code or a team's name in a table. */
export function PlainLink({ href, className, title, children }: { href: string; className?: string; title?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cx(styles.link, className)} title={title}>
      {children}
    </Link>
  );
}
