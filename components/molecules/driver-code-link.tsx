import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import { driverHref } from "@/lib/season/links";
import styles from "./driver-code-link.module.css";

/** A driver's team stripe and three-letter code, linking to their season page. */
export function DriverCodeLink({ year, number, code, colour }: { year: number; number: number; code: string; colour: string }) {
  return (
    <span className={styles.driver}>
      <TeamBar colour={colour} height={14} />
      <PlainLink href={driverHref(year, number)} className="code">{code}</PlainLink>
    </span>
  );
}
