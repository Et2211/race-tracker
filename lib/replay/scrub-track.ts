/**
 * The scrubber's track as a CSS gradient: what is played so far (red) and what car data is loaded
 * (lighter) or still to come (darker), along the span [start, end). Colours are CSS variables
 * (see .scrubber in globals.css), so the theme decides them.
 */
export function scrubTrack(ranges: [number, number][], start: number, end: number, time: number): string {
  const len = end - start;
  if (len <= 0) return "var(--scrub-empty)";
  const pct = (ms: number) => Math.min(100, Math.max(0, ((ms - start) / len) * 100));
  const played = pct(time);
  // Every place the colour may change, in order.
  const cuts = new Set<number>([0, 100, played]);
  for (const [from, to] of ranges) {
    cuts.add(pct(from));
    cuts.add(pct(to));
  }
  const xs = [...cuts].sort((first, second) => first - second);
  const loadedAt = (position: number) => ranges.some(([from, to]) => position >= pct(from) && position < pct(to));
  const stops: string[] = [];
  for (let index = 0; index < xs.length - 1; index++) {
    const [from, to] = [xs[index], xs[index + 1]];
    if (to <= from) continue;
    const mid = (from + to) / 2;
    const colour = mid < played ? (loadedAt(mid) ? "var(--scrub-played)" : "var(--scrub-played-empty)") : loadedAt(mid) ? "var(--scrub-loaded)" : "var(--scrub-empty)";
    const prev = stops.at(-1);
    // Merge with the previous stretch when the colour does not change.
    if (prev?.startsWith(colour + " ")) stops[stops.length - 1] = `${colour} ${prev.split(" ")[1]} ${round(to)}%`;
    else stops.push(`${colour} ${round(from)}% ${round(to)}%`);
  }
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

const round = (value: number) => Math.round(value * 100) / 100;
