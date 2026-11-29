"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Snapshot } from "@/lib/dashboard/model";
import { strategyAt } from "@/lib/dashboard/strategy-at";
import { raceOfSessionHref } from "@/lib/season/links";
import type { SessionMeta } from "@/lib/session/types";
import { CompoundLegend } from "@/components/molecules/compound-legend";
import { Dialog } from "@/components/molecules/dialog";
import { StrategyChart } from "@/components/organisms/season/strategy-chart";
import { StrategyTable } from "@/components/organisms/season/strategy-table";
import { alignStints } from "@/lib/driver/stints";

/**
 * Every driver's tyres so far, near full size over the dashboard: the running order from the top,
 * stints up to the lap each car is on. It follows the playhead (a replay shows stops as they
 * happen) or, live, the feed.
 */
export function TyreStrategyDialog({ meta, snapshot, live, onClose }: { meta: SessionMeta; snapshot: Snapshot; live: boolean; onClose: () => void }) {
  const { drivers, pits, raceControl } = meta;
  const stints = meta.stints ? alignStints(meta.stints, meta.laps) : null;
  const { race: rows, retired, beforeStart, totalLaps, t: time } = snapshot;
  const strategy = useMemo(
    () => strategyAt({ sessionKey: meta.session.session_key, drivers, rows: rows ?? [], retired, stints: stints ?? [], pits, raceControl, totalLaps: live ? null : totalLaps, beforeStart, time }),
    [meta.session.session_key, drivers, rows, retired, stints, pits, raceControl, live, totalLaps, beforeStart, time],
  );
  const shown = strategy.drivers.filter((driver) => driver.stints.length > 0);
  const compounds = shown.flatMap((driver) => driver.stints.map((stint) => stint.compound));
  const redFlag = shown.some((driver) => driver.stints.some((stint) => stint.redFlag));
  const isRace = meta.session.session_name === "Race";
  return (
    <Dialog
      titleId="tyre-strategy-title"
      title="Tyre strategy"
      aside={
        !live && isRace ? (
          <Link href={raceOfSessionHref(meta.session.year, meta.session.session_key)} className="inline-link" prefetch={false}>
            The race in detail →
          </Link>
        ) : null
      }
      onClose={onClose}
    >
      <p className="note">
        {live ? "Live: " : "At this moment of the replay: "}
        the running order from the top, each car&apos;s stints up to the lap it is on{live ? "; the chart runs to the leader's lap" : ""}.{" "}
        {redFlag ? "A red line marks tyres fitted under the red flag. " : ""}
        Hatching marks a set that had already done laps. {live ? "A stop shows once OpenF1 sends the new stint, often a lap or so later, and the compound can be blank for a moment." : "A stop shows once the car leaves the pit lane."}
      </p>
      {beforeStart ? (
        <p className="note">The strategy fills in from lights out.</p>
      ) : shown.length === 0 ? (
        <p className="note">No tyre data yet.</p>
      ) : (
        <>
          <CompoundLegend compounds={compounds} usedSets={shown.some((driver) => driver.stints.some((stint) => stint.ageAtStart))} />
          <StrategyChart strategy={{ ...strategy, drivers: shown }} label={meta.session.circuit_short_name} />
          <StrategyTable strategy={{ ...strategy, drivers: shown }} resultHeading="Now" />
        </>
      )}
    </Dialog>
  );
}
