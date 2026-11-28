/** 95.587 -> "1:35.587". Null when the time is missing. */
export function formatLapTime(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return "–";
  const ms = Math.round(seconds * 1000);
  const minutes = Math.floor(ms / 60000);
  const secondsText = ((ms % 60000) / 1000).toFixed(3).padStart(6, "0");
  return minutes > 0 ? `${minutes}:${secondsText}` : ((ms % 60000) / 1000).toFixed(3);
}

/** 29.099 -> "29.099". */
export function formatSector(seconds: number | null | undefined): string {
  return seconds == null || !Number.isFinite(seconds) ? "–" : seconds.toFixed(3);
}

/** UTC clock time of an epoch-ms instant, "13:12:24". */
export function formatClock(ms: number): string {
  return new Date(ms).toISOString().slice(11, 19);
}

const twoDigits = (value: number) => String(value).padStart(2, "0");

/** A session clock's time left: m:ss, or h:mm:ss from an hour up, rounded up as session clocks are. */
export function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  if (seconds >= 3600) return `${Math.floor(seconds / 3600)}:${twoDigits(Math.floor(seconds / 60) % 60)}:${twoDigits(seconds % 60)}`;
  return `${Math.floor(seconds / 60)}:${twoDigits(seconds % 60)}`;
}
