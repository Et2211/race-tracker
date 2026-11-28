/** The season page's analyses, in tab order; the first is shown without a `?view=`. */
export const SEASON_VIEWS = [
  { id: "pace", label: "Car pace" },
  { id: "teammates", label: "Teammates" },
  { id: "racecraft", label: "Racecraft" },
  { id: "qualifying", label: "Qualifying vs race" },
  { id: "tyres", label: "Tyres" },
  { id: "wear", label: "Tyre wear" },
  { id: "undercuts", label: "Undercuts" },
  { id: "pits", label: "Pit stops" },
  { id: "stewards", label: "Stewards" },
] as const;

export type SeasonView = (typeof SEASON_VIEWS)[number]["id"];

/** The view a `?view=` asks for; car pace for anything else. */
export function seasonView(value: string | string[] | undefined): SeasonView {
  const wanted = Array.isArray(value) ? value[0] : value;
  return SEASON_VIEWS.find((view) => view.id === wanted)?.id ?? "pace";
}

/** A season page's address: `/season/2026`, or `/season/2026?view=racecraft`. */
export const seasonHref = (year: number, view: SeasonView) => (view === "pace" ? `/season/${year}` : `/season/${year}?view=${view}`);
