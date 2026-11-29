/** A race page's views, in tab order; the first is shown without a `?view=`. */
export const RACE_VIEWS = [
  { id: "strategy", label: "Strategy" },
  { id: "wear", label: "Tyre wear" },
  { id: "pits", label: "Pit stops" },
  { id: "undercuts", label: "Undercuts" },
  { id: "places", label: "Places" },
  { id: "stewards", label: "Stewards" },
] as const;

export type RaceView = (typeof RACE_VIEWS)[number]["id"];

/** The view a `?view=` asks for; the strategy for anything else. */
export function raceView(value: string | string[] | undefined): RaceView {
  const wanted = Array.isArray(value) ? value[0] : value;
  return RACE_VIEWS.find((view) => view.id === wanted)?.id ?? "strategy";
}

/** A race page's address: `/season/2026/race/14`, or `/season/2026/race/14?view=pits`. */
export const raceViewHref = (year: number, round: number, view: RaceView) => (view === "strategy" ? `/season/${year}/race/${round}` : `/season/${year}/race/${round}?view=${view}`);
