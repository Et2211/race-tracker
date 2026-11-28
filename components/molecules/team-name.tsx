import { Swatch } from "@/components/atoms/swatch";
import styles from "./team-name.module.css";

/** A team's colour square and name, the name cut short with "…" if it doesn't fit. */
export function TeamName({ team, colour }: { team: string; colour: string }) {
  return (
    <>
      <Swatch colour={colour} />
      <span className={styles.name} data-team-name="">{team}</span>
    </>
  );
}
