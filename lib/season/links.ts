/** "Red Bull Racing" becomes "red-bull-racing": a team's part of its page's address. */
export const teamSlug = (team: string) =>
  team
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A driver's season page: `/season/2026/driver/4`. */
export const driverHref = (year: number, number: number) => `/season/${year}/driver/${number}`;

/** A team's season page: `/season/2026/team/red-bull-racing`. */
export const teamHref = (year: number, team: string) => `/season/${year}/team/${teamSlug(team)}`;
