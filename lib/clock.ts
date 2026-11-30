/**
 * The time as far as what the site shows is concerned: which season is current, what is upcoming,
 * what a countdown counts to.
 *
 * In development, NEXT_PUBLIC_PREVIEW_NOW (a time such as 2027-01-02T12:00Z) moves it to that
 * time, still ticking, to preview the site as it will be then (`npm run preview:after-final`,
 * `npm run preview:new-season`). While previewing, nothing is written to the store (see
 * `previewing`). Production builds ignore it. Tokens, locks and live relays use the real clock.
 */
let offset: number | null = null;

function previewOffset(): number {
  if (offset !== null) return offset;
  const asked = process.env.NODE_ENV === "production" ? undefined : process.env.NEXT_PUBLIC_PREVIEW_NOW;
  if (!asked) return (offset = 0);
  const target = Date.parse(asked);
  if (Number.isNaN(target)) throw new Error(`NEXT_PUBLIC_PREVIEW_NOW is not a time: ${asked}`);
  return (offset = target - Date.now());
}

/** Milliseconds since 1970, as `Date.now()`, moved to the preview time when there is one. */
export const now = (): number => Date.now() + previewOffset();

/** The season under way (or just ended): the current UTC year. */
export const currentYear = (): number => new Date(now()).getUTCFullYear();

/** Whether the clock is moved for a preview: stored data is then read but never written. */
export const previewing = (): boolean => previewOffset() !== 0;
