"use client";

import { useState } from "react";
import type { StrategyDigest } from "@/lib/season/strategy";
import type { SessionMeta } from "@/lib/session/types";
import { Button } from "@/components/atoms/button";
import { TyreStrategyDialog } from "./tyre-strategy-dialog";

/** "Tyre strategy": opens every driver's stints so far, over the dashboard. */
export function TyreStrategyButton({ meta, strategy, beforeStart, live }: { meta: SessionMeta; strategy: StrategyDigest; beforeStart: boolean; live: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button kind="tab" aria-haspopup="dialog" onClick={() => setOpen(true)}>Tyre strategy</Button>
      {open && <TyreStrategyDialog meta={meta} strategy={strategy} beforeStart={beforeStart} live={live} onClose={() => setOpen(false)} />}
    </>
  );
}
