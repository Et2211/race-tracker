import type { HeadToHead } from "@/lib/season/head-to-head";
import { PairingCard } from "./pairing-card";
import styles from "./teammate-head-to-head.module.css";

/** A card per pair of teammates, the regular pairings first. */
export function TeammateHeadToHead({ headToHead, year }: { headToHead: HeadToHead; year: number }) {
  if (!headToHead.pairings.length) return <p className="note">The head-to-heads start once a qualifying or race of {year} is stored.</p>;
  return (
    <div className={styles.grid}>
      {headToHead.pairings.map((pairing) => <PairingCard key={`${pairing.team}-${pairing.drivers[0].number}-${pairing.drivers[1].number}`} pairing={pairing} year={year} />)}
    </div>
  );
}
