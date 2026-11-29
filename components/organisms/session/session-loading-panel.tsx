import type { SessionLoader } from "@/lib/replay/session-loader";
import { buttonClass } from "@/components/atoms/button";
import { TrackLoader } from "@/components/molecules/track-loader";
import { panelClass } from "@/components/atoms/panel";
import { NotLivePanel } from "./not-live-panel";
import styles from "./session-loading-panel.module.css";

/**
 * Before the session's data has arrived: its circuit with a car lapping it (one request, so no
 * progress to show), an error with a retry, or why a live link can't open.
 */
export function SessionLoadingPanel({ loader, sessionKey, live, circuitKey }: { loader: SessionLoader; sessionKey: number; live: boolean; circuitKey: number | null }) {
  const { state } = loader;
  return (
    <section className={panelClass()} aria-live="polite">
      {state.phase === "error" && state.notLive ? (
        <NotLivePanel why={state.notLive} sessionKey={sessionKey} onRetry={loader.retry} />
      ) : state.phase === "error" ? (
        <>
          <h2>{live ? "Could not connect to the live session" : "Could not load this session"}</h2>
          <p className="note" role="alert">{state.message}</p>
          <button className={buttonClass("tab", styles.retry)} onClick={loader.retry}>Try again</button>
        </>
      ) : (
        <>
          <h2>{live ? "Connecting to the live session" : "Loading the session"}</h2>
          <TrackLoader circuitKey={circuitKey} label={`${state.phase === "meta" ? state.message : "Loading"}…`} />
        </>
      )}
    </section>
  );
}
