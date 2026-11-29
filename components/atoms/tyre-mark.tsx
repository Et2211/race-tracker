import { compoundColour, compoundLetter, compoundName } from "@/lib/driver/tyres";
import styles from "./tyre-mark.module.css";

/** A tyre as on the timing screens: its compound's letter in a ring of its colour, then its age (the lap of the set's life, from 1). */
export function TyreMark({ compound, age }: { compound: string | null; age: number | null }) {
  return (
    <span className={styles.tyre}>
      <span className={styles.ring} style={{ borderColor: compoundColour(compound) }} aria-hidden="true">{compoundLetter(compound)}</span>
      <span aria-hidden="true">{age ?? ""}</span>
      <span className="sr-only">{compound ? compoundName(compound) : "Compound not known"}{age !== null ? `, lap ${age} on the set` : ""}</span>
    </span>
  );
}
