import type { CornerRow } from "@/lib/driver/corners";
import type { LapOption } from "@/lib/driver/lap-compare";
import { InsetCard } from "@/components/molecules/inset-card";

/** In words: where the time between the two laps came from, and the corners that made the most. */
export function CornerSummary({ rows, lapA, lapB, nameA, code }: { rows: CornerRow[]; lapA: LapOption; lapB: LapOption; nameA: string; code: (driver: number) => string }) {
  // Only when every corner has a time: otherwise the corners don't add up to the lap.
  if (!rows.every((row) => row.gain !== null)) return null;
  const total = rows.reduce((sum, row) => sum + row.gain!, 0);
  const lapGain = lapB.time - lapA.time;
  const ranked = [...rows].sort((first, second) => second.gain! - first.gain!);
  const best = ranked.filter((row) => row.gain! > 0.02).slice(0, 3);
  const worst = ranked.filter((row) => row.gain! < -0.02).slice(-3).reverse();
  return (
    <InsetCard>
      <p style={{ margin: 0 }}>
        Through the corners {nameA} was {total >= 0 ? "quicker" : "slower"} by <strong>{Math.abs(total).toFixed(2)} s</strong>
        {Math.abs(lapGain - total) >= 0.01 ? (
          <>, and {lapGain - total >= 0 ? "gained" : "lost"} {Math.abs(lapGain - total).toFixed(2)} s on the straights between them</>
        ) : null}
        , {lapGain >= 0 ? `${Math.abs(lapGain).toFixed(3)} s quicker` : `${Math.abs(lapGain).toFixed(3)} s slower`} over the lap.
      </p>
      {(best.length > 0 || worst.length > 0) && (
        <p className="note" style={{ marginTop: 6 }}>
          {best.length > 0 && <>Most gained by {code(lapA.driver)}: {best.map((row) => `${row.corner.label} (${row.gain!.toFixed(2)} s)`).join(", ")}. </>}
          {worst.length > 0 && <>Most gained by {code(lapB.driver)}: {worst.map((row) => `${row.corner.label} (${(-row.gain!).toFixed(2)} s)`).join(", ")}.</>}
        </p>
      )}
    </InsetCard>
  );
}
