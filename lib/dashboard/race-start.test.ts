import { describe, expect, it } from "vitest";
import type { RaceControl } from "@/lib/openf1/types";
import { formatCountdown } from "@/lib/timing/format";
import { abortedStartText, localClock, startPhase, startPhaseText } from "./race-start";

const say = (date: string, message: string) => ({ date, message, category: "Other", flag: null, lap_number: 1 }) as unknown as RaceControl;
const at = (clock: string) => Date.parse(`2026-06-14T${clock}Z`);
const phaseAt = (raceControl: RaceControl[], clock: string, scheduled: string, lightsOut: string, gmtOffset = "00:00:00") =>
  startPhase({ raceControl, scheduled: at(scheduled), lightsOut: at(lightsOut), time: at(clock), gmtOffset });
const text = (raceControl: RaceControl[], clock: string, scheduled: string, lightsOut: string, gmtOffset?: string) => {
  const phase = phaseAt(raceControl, clock, scheduled, lightsOut, gmtOffset);
  return phase ? startPhaseText(phase, at(clock), formatCountdown) : "under way";
};

describe("a race before lights out", () => {
  it("counts down to the formation lap at the scheduled time, then shows it until lights out", () => {
    expect(text([], "12:55:48", "13:00:00", "13:04:04")).toBe("Formation lap in 4:12");
    expect(text([], "13:02:00", "13:00:00", "13:04:04")).toBe("Formation lap");
    expect(text([], "13:04:05", "13:00:00", "13:04:04")).toBe("under way");
  });

  it("follows a new formation lap time, given in local time (2026 Japan: 14:10 at Suzuka, UTC+9)", () => {
    const messages = [say("2026-06-14T04:18:28Z", "FORMATION LAP WILL START AT 14:10")];
    expect(text(messages, "04:30:00", "05:00:00", "05:14:02", "09:00:00")).toBe("Formation lap in 40:00");
    expect(text(messages, "05:05:00", "05:00:00", "05:14:02", "09:00:00")).toBe("Formation lap in 5:00");
    expect(text(messages, "05:11:00", "05:00:00", "05:14:02", "09:00:00")).toBe("Formation lap");
  });

  it("says when the start is aborted, and how much shorter that makes the race (2026 Canada: twice)", () => {
    const messages = [say("2026-06-14T20:03:19Z", "EXTRA FORMATION LAP"), say("2026-06-14T20:06:36Z", "EXTRA FORMATION LAP")];
    expect(text(messages, "20:04:00", "20:00:00", "20:09:47", "-04:00:00")).toBe("Start aborted · extra formation lap");
    expect(text(messages, "20:07:00", "20:00:00", "20:09:47", "-04:00:00")).toBe("Start aborted · extra formation lap (2)");
    expect(abortedStartText(1)).toBe("Aborted start: an extra formation lap, so the race is one lap shorter.");
    expect(abortedStartText(2)).toBe("2 aborted starts: an extra formation lap each, so the race is two laps shorter.");
  });

  it("follows a delayed, suspended and restarted start (2026 round 16, Kuala Lumpur, UTC+8)", () => {
    const messages = [
      say("2026-06-14T06:42:57Z", "DELAYED START"),
      say("2026-06-14T07:30:05Z", "FORMATION LAP WILL START AT 15:40"),
      say("2026-06-14T07:35:03Z", "FORMATION LAP(S) BEHIND SAFETY CAR"),
      say("2026-06-14T07:45:11Z", "STARTING PROCEDURE SUSPENDED"),
      say("2026-06-14T08:22:26Z", "RACE WILL START AT 16:33"),
    ];
    const kl = (clock: string) => text(messages, clock, "07:00:00", "08:33:00", "08:00:00");
    expect(kl("06:50:00")).toBe("Start delayed");
    expect(kl("07:36:00")).toBe("Formation lap in 4:00");
    expect(kl("07:41:00")).toBe("Formation lap behind the safety car");
    expect(kl("08:00:00")).toBe("Start suspended");
    expect(kl("08:30:00")).toBe("Race start in 3:00");
  });

  it("reads a local clock time on the track's day, past midnight as the next day", () => {
    expect(new Date(localClock(14, 10, at("04:18:28"), "09:00:00")).toISOString()).toBe("2026-06-14T05:10:00.000Z");
    expect(new Date(localClock(0, 5, Date.parse("2026-06-14T23:50:00Z"), "00:00:00")).toISOString()).toBe("2026-06-15T00:05:00.000Z");
  });
});
