import type { PitBattle } from "@/lib/season/undercut";
import { gainedText } from "@/lib/season/undercut-words";
import { DriverCodeLink } from "@/components/molecules/driver-code-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./battle-table.module.css";

const gapText = (behind: number) => `${Math.abs(behind).toFixed(1)} s ${behind > 0 ? "behind" : "ahead"}`;

/** Each undercut or overcut in one race: who tried it, on whom, the gaps before and after, and whether it worked. */
export function BattleTable({ battles, year }: { battles: PitBattle[]; year: number }) {
  return (
    <ScrollRegion label="Every undercut and overcut">
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">Every undercut and overcut: who stopped first and when, who stopped after, the first car&apos;s gap before and after, and whether it worked</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Stopped first</th>
            <th scope="col" className="left">Then</th>
            <th scope="col" className="left">Tried</th>
            <th scope="col" title="The first car to stop, against the other, before the stops">Before</th>
            <th scope="col" title="The first car to stop, against the other, once both were back up to speed">After</th>
            <th scope="col" title="Time the first car to stop gained">Gained</th>
            <th scope="col">Worked</th>
          </tr>
        </thead>
        <tbody>
          {battles.map((battle) => (
            <tr key={`${battle.first.number}-${battle.first.lap}-${battle.second.number}`}>
              <th scope="row" className="left"><DriverCodeLink year={year} number={battle.first.number} code={battle.first.code} colour={battle.first.colour} /> L{battle.first.lap}</th>
              <td className="left muted"><DriverCodeLink year={year} number={battle.second.number} code={battle.second.code} colour={battle.second.colour} /> L{battle.second.lap}</td>
              <td className="left">{battle.kind === "undercut" ? `Undercut, by ${battle.first.code}` : `Overcut, by ${battle.second.code}`}</td>
              <td className="num">{gapText(battle.before)}</td>
              <td className="num">{gapText(battle.after)}</td>
              <td className="num">{gainedText(battle.gained)}</td>
              <td className={battle.worked ? "num strong" : "num muted"}>{battle.worked ? "Yes" : "No"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
