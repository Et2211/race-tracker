"use client";

import { useState } from "react";
import { Button, buttonGroupClass } from "@/components/atoms/button";
import type { DriverSeason } from "@/lib/season/driver-season";
import { DRIVER_MEASURES, measureLines, measureScale, topByTotal, type DriverMeasureId } from "@/lib/season/driver-measures";
import { RoundCompare } from "./round-compare";

/**
 * Drivers compared round by round on one measure, or on any of `measures` with a switch between
 * them (the drivers chosen stay as it switches: one RoundCompare, whose choice is its own state). Lines come in `order` (car pace, fastest first),
 * a team's second driver dashed. Starts with the first four, or for a running total the four
 * highest at the end.
 *
 * Give each use its own `key`: the season tabs render this in the same place, and a client-side
 * switch between them would otherwise keep the last tab's measure and drivers.
 */
export function DriverMeasureCompare({ drivers, rounds, measures, order, dashed, label, note }: {
  drivers: DriverSeason[];
  rounds: { round: number; label: string }[];
  measures: DriverMeasureId[];
  /** Driver ids, the order of their buttons. */
  order: string[];
  /** Driver ids drawn dashed. */
  dashed: string[];
  /** Names the chart and its buttons: "Places round by round". */
  label: string;
  note?: React.ReactNode;
}) {
  const [measure, setMeasure] = useState<DriverMeasureId>(measures[0]);
  const lines = measureLines(measure, drivers, rounds, order, dashed);
  const initial = DRIVER_MEASURES[measure].kind === "total" ? topByTotal(lines, 4) : lines.slice(0, 4).map((line) => line.id);
  const controls =
    measures.length > 1 ? (
      <div className={buttonGroupClass} style={{ alignSelf: "flex-start" }} role="group" aria-label={`${label}: measure`}>
        {measures.map((id) => (
          <Button key={id} kind="seg-small" aria-pressed={id === measure} onClick={() => setMeasure(id)}>
            {DRIVER_MEASURES[id].label}
          </Button>
        ))}
      </div>
    ) : null;
  return (
    <RoundCompare
      lines={lines}
      rounds={rounds}
      scale={measureScale(measure, lines)}
      noun="drivers"
      initial={initial}
      label={label}
      groupLabel={`${label}: drivers`}
      controls={controls}
      note={note}
    />
  );
}
