import Link from "next/link";
import type { DriverSeason } from "@/lib/season/driver-season";
import { driverHref } from "@/lib/season/links";
import { buttonClass } from "@/components/atoms/button";
import { TeamBar } from "@/components/atoms/team-bar";
import styles from "./team-drivers-list.module.css";

/** A team's drivers this season, each a link to their own page. */
export function TeamDriversList({ drivers, colour, year }: { drivers: DriverSeason[]; colour: string; year: number }) {
  return (
    <ul className={styles.list}>
      {drivers.map((driver) => (
        <li key={driver.number}>
          <Link href={driverHref(year, driver.number)} className={buttonClass("tab")}>
            <span className={styles.driver}>
              <TeamBar colour={colour} height={14} />
              {driver.name} <span className="muted">#{driver.number}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
