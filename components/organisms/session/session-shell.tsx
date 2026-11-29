"use client";

import { BackLink } from "@/components/atoms/back-link";
import { PageLayout } from "@/components/templates/page-layout";
import type { SessionLoader } from "@/lib/replay/session-loader";
import { SessionLoadingPanel } from "./session-loading-panel";
import { SessionView } from "./session-view";

/** A session page: the loading panel (drawing the session's circuit) until the session's data has arrived, then the dashboard. */
export function SessionShell({ loader, sessionKey, initialTime, onPlayhead, live, circuitKey }: { loader: SessionLoader; sessionKey: number; initialTime: number | null; onPlayhead: (time: number) => void; live: boolean; circuitKey: number | null }) {
  const { meta } = loader;
  if (!meta) {
    return (
      <PageLayout>
        <BackLink />
        <SessionLoadingPanel loader={loader} sessionKey={sessionKey} live={live} circuitKey={circuitKey} />
      </PageLayout>
    );
  }
  return <SessionView loader={loader} meta={meta} initialTime={initialTime} onPlayhead={onPlayhead} live={live} />;
}
