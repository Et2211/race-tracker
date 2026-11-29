"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { SeriesToggle } from "@/components/molecules/series-toggle";
import type { RoundScale } from "@/lib/season/round-scale";
import type { RoundSeries } from "@/lib/season/round-series";
import { RoundCompareChart } from "./round-compare-chart";
import styles from "./round-compare.module.css";

/**
 * Teams or drivers on one round-by-round chart: a button for each switches its line on or off; the
 * rest stay in grey. Starts with `initial` (ids); Select all, Reset and Clear set them all at once.
 * `controls` (a switch between measures, say) sit above; the choice of lines stays as the scale
 * and lines change with them.
 */
export function RoundCompare({ lines, rounds, scale, noun, initial, label, groupLabel, controls, note }: {
  lines: RoundSeries[];
  rounds: { round: number; label: string }[];
  scale: RoundScale;
  /** "teams", "drivers". */
  noun: string;
  initial: string[];
  /** Names the chart: "Compare teams". */
  label: string;
  /** Names the buttons; "Teams to compare" unless a page has two such groups. */
  groupLabel?: string;
  /** Above the buttons: a switch between measures. */
  controls?: React.ReactNode;
  /** Under the chart: how to read it. */
  note?: React.ReactNode;
}) {
  const [chosenIds, setChosenIds] = useState<string[]>(initial);
  const toggle = (id: string) => setChosenIds((current) => (current.includes(id) ? current.filter((chosen) => chosen !== id) : [...current, id]));
  const chosen = lines.filter((line) => chosenIds.includes(line.id));
  return (
    <div className={styles.compare}>
      {controls}
      <div className={styles.toggles} role="group" aria-label={groupLabel ?? `${noun[0].toUpperCase()}${noun.slice(1)} to compare`}>
        {lines.map((line) => <SeriesToggle key={line.id} label={line.short ?? line.label} colour={line.colour} pressed={chosenIds.includes(line.id)} onToggle={() => toggle(line.id)} />)}
        <span className={styles.actions}>
          <Button kind="seg-small" onClick={() => setChosenIds(lines.map((line) => line.id))} disabled={chosen.length === lines.length}>Select all</Button>
          <Button kind="seg-small" onClick={() => setChosenIds(initial)}>Reset</Button>
          <Button kind="seg-small" onClick={() => setChosenIds([])} disabled={!chosenIds.length}>Clear</Button>
        </span>
      </div>
      {/* Always there, one line high, so choosing never moves the chart. */}
      <p className={`note ${styles.status}`} role="status">{chosen.length ? `${chosen.length} of ${lines.length} ${noun} shown` : `Pick ${noun} above to compare them.`}</p>
      <RoundCompareChart chosen={chosen} others={lines.filter((line) => !chosenIds.includes(line.id))} rounds={rounds} scale={scale} label={label} />
      {note ? <p className="note">{note}</p> : null}
    </div>
  );
}
