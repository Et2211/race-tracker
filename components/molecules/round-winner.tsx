import { TeamBar } from "@/components/atoms/team-bar";
import styles from "./round-winner.module.css";

/** "▍Winner Antonelli #12": a round's winner, in their team's colour. */
export function RoundWinner({ winner }: { winner: { name: string; number: number; colour: string } }) {
  return (
    <div className={styles.winner}>
      <TeamBar colour={winner.colour} height={16} /> Winner <strong>{winner.name}</strong> #{winner.number}
    </div>
  );
}
