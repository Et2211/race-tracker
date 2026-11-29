"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { SeriesToggle } from "@/components/molecules/series-toggle";
import type { PaceRound } from "@/lib/season/car-pace";
import type { PaceSeries } from "@/lib/season/pace-series";
import { PaceCompareChart } from "./pace-compare-chart";
import styles from "./pace-compare.module.css";

/**
 * Two or more teams (or drivers) on one chart: a button for each switches its line on or off; the
 * rest stay in grey. Starts with the first `initial` (the fastest, as `lines` come ranked); Select
 * all, Reset and Clear set them all at once.
 */
export function PaceCompare({ lines, rounds, ceiling, noun, initial = 3 }: { lines: PaceSeries[]; rounds: PaceRound[]; ceiling: number; /** "teams", "drivers". */ noun: string; initial?: number }) {
  const start = lines.slice(0, initial).map((line) => line.id);
  const [chosenIds, setChosenIds] = useState<string[]>(start);
  const toggle = (id: string) => setChosenIds((current) => (current.includes(id) ? current.filter((chosen) => chosen !== id) : [...current, id]));
  const chosen = lines.filter((line) => chosenIds.includes(line.id));
  return (
    <div className={styles.compare}>
      <div className={styles.toggles} role="group" aria-label={`${noun[0].toUpperCase()}${noun.slice(1)} to compare`}>
        {lines.map((line) => <SeriesToggle key={line.id} label={line.short ?? line.label} colour={line.colour} pressed={chosenIds.includes(line.id)} onToggle={() => toggle(line.id)} />)}
        <span className={styles.actions}>
          <Button kind="seg-small" onClick={() => setChosenIds(lines.map((line) => line.id))} disabled={chosen.length === lines.length}>Select all</Button>
          <Button kind="seg-small" onClick={() => setChosenIds(start)}>Reset</Button>
          <Button kind="seg-small" onClick={() => setChosenIds([])} disabled={!chosenIds.length}>Clear</Button>
        </span>
      </div>
      {/* Always there, one line high, so choosing never moves the chart. */}
      <p className={`note ${styles.status}`} role="status">{chosen.length ? `${chosen.length} of ${lines.length} ${noun} shown` : `Pick ${noun} above to compare them.`}</p>
      <PaceCompareChart chosen={chosen} others={lines.filter((line) => !chosenIds.includes(line.id))} rounds={rounds} ceiling={ceiling} label={`Compare ${noun}`} />
    </div>
  );
}
