"use client";

import { useEffect, useMemo, useState } from "react";
import { compareCorners, cornersFromMultiViewer, cornersFromSpeed, type CircuitCorners, type CornerSet } from "@/lib/driver/corners";
import { gapStory, lineCrossings } from "@/lib/driver/gaps";
import { bestOption, lapOptions, officialOf, type LapOption } from "@/lib/driver/lap-compare";
import { isTrace, lapTrace, type TraceState } from "@/lib/driver/lap-trace";
import { driverPace } from "@/lib/driver/pace";
import { labelRetirements, passes, type Pass } from "@/lib/driver/passes";
import { isRetiredAt, retirements } from "@/lib/incident/retired";
import { lapAt } from "@/lib/driver/summary";
import { floorIndex, type TelemetryIndex } from "@/lib/session/telemetry";
import type { SessionMeta } from "@/lib/session/types";
import type { GapEvent } from "./gaps-tab";
import { alignStints } from "@/lib/driver/stints";

/*
 * What the driver focus panel works out from the session, one hook per tab. Each is given whether
 * its tab is showing (`active`) and does no work otherwise. Everything is up to the replay time `t`.
 */

/** Each driver's place at `t`, from the position feed. */
function orderAt(meta: SessionMeta, time: number): Map<number, number> {
  const out = new Map<number, number>();
  for (const position of meta.positions) {
    if (Date.parse(position.date) > time) break;
    out.set(position.driver_number, position.position);
  }
  return out;
}

/** Lights out for a race, the session start otherwise. */
const startOf = (meta: SessionMeta) => {
  const started = meta.raceControl.find((message) => message.message === "SESSION STARTED");
  return started ? Date.parse(started.date) : meta.span.start;
};

/** Every pass so far (a race only), with a retiring car's labelled once it has visibly stopped. */
export function usePasses(meta: SessionMeta, time: number, telemetry: TelemetryIndex, version: number): { start: number; allPasses: Pass[] } {
  const start = startOf(meta);
  const rawPasses = useMemo(() => (meta.kind === "race" ? passes(meta.positions, meta.pits, start) : []), [meta.kind, meta.positions, meta.pits, start]);
  // Passes of a retiring car are labelled once the car has visibly stopped, as the map removes it.
  const finalLaps = useMemo(() => retirements(meta.results, meta.laps), [meta.results, meta.laps]);
  const allPasses = useMemo(
    () =>
      labelRetirements(rawPasses, time, {
        finalLapStart: (driver) => finalLaps.get(driver),
        stoppedBy: (driver, at) => {
          const trace = telemetry.traces.get(driver);
          return !!trace && isRetiredAt(trace, finalLaps.get(driver)!, at);
        },
        speedAt: (driver, at) => {
          const car = telemetry.cars.get(driver);
          const sample = car ? floorIndex(car.t, at) : -1;
          return car && sample >= 0 && at - car.t[sample] < 2000 ? car.speed[sample] : null;
        },
      }),
    // `version` changes as telemetry loads into the same index.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rawPasses, time, finalLaps, telemetry, version],
  );
  return { start, allPasses };
}

/** Race pace: the selected driver against a rival, by default the car ahead (or behind, for the leader). */
export function useRacePace(meta: SessionMeta, active: boolean, selected: number | null, time: number, neutral: [number, number][]) {
  const [rivalChoice, setRival] = useState<number | null>(null);
  const order = useMemo(() => (active ? orderAt(meta, time) : new Map<number, number>()), [active, meta, time]);
  const rivals = useMemo(() => [...order.entries()].sort((first, second) => first[1] - second[1]).map(([driver]) => driver).filter((driver) => driver !== selected), [order, selected]);
  const mine = selected !== null ? order.get(selected) : undefined;
  const byPlace = (place: number | undefined) => [...order.entries()].find(([, pos]) => pos === place)?.[0];
  const rival = rivalChoice !== null && rivalChoice !== selected && order.has(rivalChoice) ? rivalChoice : mine === undefined ? (rivals[0] ?? null) : (byPlace(mine === 1 ? 2 : mine - 1) ?? rivals[0] ?? null);
  const pace = useMemo(() => {
    if (!active || selected === null) return null;
    const of = (driver: number) => ({ driver, ...driverPace(meta.laps, meta.stints ? alignStints(meta.stints, meta.laps) : null, meta.raceControl, meta.pits, neutral, driver, time) });
    return { main: of(selected), rival: rival !== null ? of(rival) : null };
  }, [active, selected, rival, meta, neutral, time]);
  return { pace, rivals, setRival };
}

/** Gaps at the line, lap by lap, with the driver's stops and passes on track marked. */
export function useGapStory(meta: SessionMeta, active: boolean, selected: number | null, time: number, allPasses: Pass[], neutral: [number, number][]) {
  const crossings = useMemo(() => (meta.kind === "race" ? lineCrossings(meta.laps) : new Map()), [meta.kind, meta.laps]);
  const gaps = useMemo(() => {
    if (!active || selected === null) return null;
    const story = gapStory(crossings, selected, time);
    const events: GapEvent[] = [
      ...meta.pits.filter((pit) => pit.driver_number === selected && Date.parse(pit.date) <= time).map((pit) => ({ lap: pit.lap_number, kind: "pit" as const, other: null })),
      ...allPasses
        .filter((pass) => pass.t <= time && pass.kind === "track" && (pass.by === selected || pass.of === selected))
        .map((pass) => ({ lap: lapAt(meta.laps, selected, pass.t) ?? 0, kind: pass.by === selected ? ("gained" as const) : ("lost" as const), other: pass.by === selected ? pass.of : pass.by })),
    ];
    const neutralLaps = new Set(
      meta.laps
        .filter((lap) => lap.driver_number === selected && lap.date_start && lap.lap_duration !== null)
        .filter((lap) => {
          const lapStart = Date.parse(lap.date_start!);
          return neutral.some(([from, to]) => lapStart < to && lapStart + lap.lap_duration! * 1000 > from);
        })
        .map((lap) => lap.lap_number),
    );
    return { story, events, neutralLaps };
  }, [active, selected, crossings, time, meta.pits, meta.laps, allPasses, neutral]);
  return gaps;
}

/**
 * Lap comparison: the selected driver's lap (their best by default) against another (by default the
 * fastest lap so far by anyone else), and each lap's trace once its car data has loaded. Laps finish
 * over time, so the list is rebuilt each second.
 */
export function useLapComparison(meta: SessionMeta, active: boolean, selected: number | null, time: number, telemetry: TelemetryIndex, version: number) {
  const [lapAChoice, setLapA] = useState<LapOption | null>(null);
  const [lapBChoice, setLapB] = useState<LapOption | null>(null);
  const second = Math.floor(time / 1000);
  const options = useMemo(() => (active ? lapOptions(meta.laps, meta.raceControl, second * 1000) : []), [active, meta.laps, meta.raceControl, second]);
  const findOption = (wanted: LapOption | null) => (wanted ? (options.find((option) => option.driver === wanted.driver && option.lap === wanted.lap) ?? null) : null);
  // Live, only recent laps have car data loaded, so offer those first.
  const usable = meta.source === "live" ? options.filter((option) => telemetry.covers(option.start) && telemetry.covers(option.start + option.time * 1000)) : options;
  const lapA =
    (lapAChoice?.driver === selected ? findOption(lapAChoice) : null) ??
    (selected !== null ? (bestOption(usable, selected) ?? usable.filter((option) => option.driver === selected).at(-1) ?? bestOption(options, selected) ?? options.filter((option) => option.driver === selected).at(-1) ?? null) : null);
  const others = usable.filter((option) => option.driver !== selected);
  const lapB = findOption(lapBChoice) ?? bestOption(others) ?? others.at(-1) ?? bestOption(options.filter((option) => option.driver !== selected)) ?? null;
  const traces = useMemo(() => {
    const trace = (option: LapOption | null): TraceState | null => {
      if (!option) return null;
      if (!meta.outline) return { error: "There is no track outline for this session, so laps can't be placed along it." };
      const end = option.start + option.time * 1000;
      if (meta.source === "live") {
        // The live page holds the last two minutes of car data, plus wherever the viewer has
        // scrolled back to. A lap that has only just finished may still be arriving.
        if (!telemetry.covers(option.start)) return { error: "The live page only holds car data from the last couple of minutes and from where you have scrolled back to, so this lap can't be shown. Laps finished while you watch can be." };
        if (!telemetry.covers(end)) return "loading";
      } else {
        const needed = meta.windows.filter((window) => window.from < end && window.to > option.start);
        if (!needed.length) return { error: "No car data was recorded for this lap." };
        if (needed.some((window) => !telemetry.has(window.index))) return "loading";
      }
      const pos = telemetry.traces.get(option.driver);
      const car = telemetry.cars.get(option.driver);
      if (!pos || !car) return { error: "No car data for this lap." };
      return lapTrace(meta.outline, pos, car, option.driver, option.lap, option.start, officialOf(option));
    };
    return active ? { a: trace(lapA), b: trace(lapB) } : { a: null, b: null };
    // `version` changes as telemetry loads into the same index.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, lapA?.driver, lapA?.lap, lapB?.driver, lapB?.lap, meta.outline, meta.source, meta.windows, telemetry, version]);
  return { options, lapA, lapB, setLapA, setLapB, traces };
}

/** Corners: the circuit's numbered turns (fetched once per session), else found from lap A's speed. */
export function useCorners(meta: SessionMeta, active: boolean, showRows: boolean, traces: { a: TraceState | null; b: TraceState | null }) {
  const sessionKey = meta.session.session_key;
  const [circuit, setCircuit] = useState<{ key: number; data: CircuitCorners } | null>(null);
  useEffect(() => {
    if (!active || circuit?.key === sessionKey) return;
    let live = true;
    fetch(`/api/sessions/${sessionKey}/corners`)
      .then((response) => (response.ok ? (response.json() as Promise<CircuitCorners>) : { source: "none" as const }))
      .catch(() => ({ source: "none" as const }))
      .then((data) => live && setCircuit({ key: sessionKey, data }));
    return () => {
      live = false;
    };
  }, [active, sessionKey, circuit?.key]);
  const cornerSet = useMemo((): CornerSet | null => {
    const data = circuit?.key === sessionKey ? circuit.data : null;
    if (data?.source === "multiviewer" && meta.outline) {
      const corners = cornersFromMultiViewer(meta.outline, data.corners);
      if (corners) return { source: "multiviewer", corners };
    }
    // Until the circuit's turns have arrived, don't flash corners found from the speed.
    if (!data) return null;
    return isTrace(traces.a) ? { source: "speed", corners: cornersFromSpeed(traces.a) } : null;
  }, [circuit, sessionKey, meta.outline, traces.a]);
  const cornerRows = useMemo(() => (showRows && cornerSet && isTrace(traces.a) ? compareCorners(cornerSet.corners, traces.a, isTrace(traces.b) ? traces.b : null) : null), [showRows, cornerSet, traces]);
  const year = circuit?.data.source === "multiviewer" ? circuit.data.year : null;
  return { cornerSet, cornerRows, year };
}
