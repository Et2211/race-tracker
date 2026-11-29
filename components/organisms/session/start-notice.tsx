import type { StartPhase } from "@/lib/dashboard/race-start";
import { abortedStartText } from "@/lib/dashboard/race-start";
import { AlertBox } from "@/components/molecules/alert-box";
import { AlertTitle } from "@/components/molecules/alert-title";
import { Badge } from "@/components/atoms/badge";

/** Before lights out, when the start isn't going to plan: delayed, suspended, or aborted (an extra formation lap). */
export function StartNotice({ start }: { start: StartPhase }) {
  if (start.kind === "delayed" || start.kind === "suspended") {
    return (
      <AlertBox alert>
        <Badge>{start.kind === "delayed" ? "START DELAYED" : "START SUSPENDED"}</Badge>
        <AlertTitle>{start.kind === "delayed" ? "Race control has delayed the start" : "The start procedure is suspended"}</AlertTitle>
        <p className="note">A new start time follows in race control.{start.extra ? ` ${abortedStartText(start.extra)}` : ""}</p>
      </AlertBox>
    );
  }
  if (!start.extra) return null;
  return (
    <AlertBox alert>
      <Badge>{start.extra > 1 ? `ABORTED START · ${start.extra}` : "ABORTED START"}</Badge>
      <AlertTitle>Extra formation lap</AlertTitle>
      <p className="note">{abortedStartText(start.extra)}</p>
    </AlertBox>
  );
}
