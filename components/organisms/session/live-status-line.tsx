import type { LiveStatusView } from "@/lib/live/http";
import { LiveDot } from "@/components/atoms/live-dot";
import { buttonClass } from "@/components/atoms/button";
import styles from "./live-status-line.module.css";

/** Whether the live feed is arriving, and how far behind the newest data the dashboard is. */
export function LiveStatusLine({ status, behind, synced, following, onCatchUp }: { status: LiveStatusView | null; behind: number; synced: boolean; following: boolean; onCatchUp: () => void }) {
  let text: string;
  let tone: "ok" | "warn" | "off" = "ok";
  if (!status) {
    text = "Connecting…";
    tone = "off";
  } else if (!status.configured) {
    text = "Live timing isn't available right now.";
    tone = "off";
  } else if (status.relaysAlive > 0) {
    text = status.lastSecond !== null ? "" : "Waiting for the first data";
  } else if (status.lastSeen) {
    const ago = Math.round((status.now - Date.parse(status.lastSeen)) / 1000);
    text = `Reconnecting… (no data for ${ago} s)`;
    tone = "warn";
  } else {
    text = "Waiting for the session to start";
    tone = "off";
  }
  const seconds = Math.round(behind / 1000);
  return (
    <div role="status" className={styles.status}>
      <LiveDot tone={tone === "ok" ? "live" : tone} />
      <strong>Live</strong>
      {text && <span className="muted">{text}</span>}
      {!following && seconds >= 3 && (
        <>
          <button className={buttonClass("seg")} onClick={onCatchUp}>{synced ? "Back to your stream" : "Back to live"}</button>
          <span className={`muted ${styles.behind}`}>{seconds} s behind{synced ? " (synced to your stream)" : ""}</span>
        </>
      )}
    </div>
  );
}
