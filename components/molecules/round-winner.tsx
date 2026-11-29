import { PlainLink } from "@/components/atoms/plain-link";
import { TeamBar } from "@/components/atoms/team-bar";
import styles from "./round-winner.module.css";

/** "▍Winner Antonelli #12": a round's winner, in their team's colour; the name links to `href` (their season) where given. */
export function RoundWinner({ winner, href }: { winner: { name: string; number: number; colour: string }; href?: string }) {
  return (
    <div className={styles.winner}>
      <TeamBar colour={winner.colour} height={16} /> Winner <strong>{href ? <PlainLink href={href}>{winner.name}</PlainLink> : winner.name}</strong> #{winner.number}
    </div>
  );
}
