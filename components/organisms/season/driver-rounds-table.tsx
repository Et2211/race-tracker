import type { DriverRound } from "@/lib/season/driver-season";
import { decisionText } from "@/lib/season/stewards-words";
import { signedCount } from "@/lib/season/racecraft-words";
import { raceViewHref } from "@/lib/season/race-views";
import { PlainLink } from "@/components/atoms/plain-link";
import { ScrollRegion } from "@/components/molecules/scroll-region";
import styles from "./driver-rounds-table.module.css";

const place = (value: number | null) => (value === null ? "–" : `P${value}`);
const finishText = (round: DriverRound) =>
  round.status === null ? "–" : round.status === "finished" ? place(round.finish) : round.status === "did not start" ? "Didn't start" : round.status === "disqualified" ? "Disqualified" : "Retired";

/** A driver's weekends, one row each: qualifying, grid, finish, lap 1, passes on track, and the stewards; a raced round opens the race. */
export function DriverRoundsTable({ rounds, code, year }: { rounds: DriverRound[]; code: string; year: number }) {
  return (
    <ScrollRegion label={`${code}, round by round`}>
      <table className={`timing ${styles.table}`}>
        <caption className="sr-only">{code}, round by round: qualifying, grid, finish, places on lap 1, passes on track, and the stewards</caption>
        <thead>
          <tr>
            <th scope="col" className="left">Round</th>
            <th scope="col">Qualifying</th>
            <th scope="col" title="Place at lights out, grid penalties included">Grid</th>
            <th scope="col">Finish</th>
            <th scope="col" title="Places gained on lap 1">Lap 1</th>
            <th scope="col" title="Passes on track made / lost">Passes</th>
            <th scope="col" className={`left ${styles.cell}`}>Stewards</th>
          </tr>
        </thead>
        <tbody>
          {rounds.map((round) => (
            <tr key={round.round}>
              <th scope="row" className="left">
                {round.status !== null ? <PlainLink href={raceViewHref(year, round.round, "places")}>R{round.round} {round.label}</PlainLink> : <>R{round.round} {round.label}</>}
              </th>
              <td className="num">{place(round.qualifying)}</td>
              <td className="num">{place(round.grid)}</td>
              <td className="num strong">{finishText(round)}</td>
              <td className="num">{round.lapOne === null ? "–" : signedCount(round.lapOne)}</td>
              <td className="num">{round.passes ? `${round.passes.made.track} / ${round.passes.lost.track}` : "–"}</td>
              <td className={`left ${styles.cell}`}>
                {[...round.penalties.map(decisionText), round.deletedLaps ? `${round.deletedLaps} lap${round.deletedLaps === 1 ? "" : "s"} deleted` : ""].filter(Boolean).join(" · ") || "–"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
